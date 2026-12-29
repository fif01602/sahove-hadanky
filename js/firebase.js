// 🔥 FIREBASE — živé dáta pre všetkých hráčov (hodinky, vydané updaty, správy, kódy).
// Všetko je v jednom dokumente live/hodinky: { hours, releases, messages, codes, quests, bosses, boosts, statsUntil }
// (rovnaký tvar ako happy-hour.json). Čítať ho môže každý, zapisovať len admin —
// stráži to pravidlo vo Firebase (Firestore → Rules), nie tento súbor.
// firebaseConfig nie je tajný; heslo admina sa do kódu NIKDY nepíše.
// Knižnica sa sťahuje až za behu, aby nespomalila štart appky.
// Limit zadarmo: 50 000 čítaní a 20 000 zápisov denne → zmena = 1 čítanie na hráča.

const firebaseConfig = {
  apiKey: 'AIzaSyDan7zYMlSPG2b69WdOomS6O0sFBve2E24',
  authDomain: 'sachove-ulohy.firebaseapp.com',
  projectId: 'sachove-ulohy',
  storageBucket: 'sachove-ulohy.firebasestorage.app',
  messagingSenderId: '953655122287',
  appId: '1:953655122287:web:59cfaa903a3eaa824a309a',
}
const ADMIN_UID = 'MCIGjqeoaiRqjuSXLxioc7ZTCNC2'
const SDK = 'https://www.gstatic.com/firebasejs/12.6.0/firebase-'
const RETRY_MS = 10 * 60 * 1000

let appP = null, dbP = null, authP = null
let admin = false

function getApp() {
  appP = appP || import(SDK + 'app.js').then(m => m.initializeApp(firebaseConfig)).catch(e => { appP = null; throw e })
  return appP
}

function getDb() {
  dbP = dbP || Promise.all([getApp(), import(SDK + 'firestore.js')])
    .then(([app, fs]) => ({ fs, ref: fs.doc(fs.getFirestore(app), 'live', 'hodinky') }))
    .catch(e => { dbP = null; throw e })
  return dbP
}

function getAuthKit() {
  authP = authP || Promise.all([getApp(), import(SDK + 'auth.js')])
    .then(([app, au]) => ({ au, auth: au.getAuth(app) }))
    .catch(e => { authP = null; throw e })
  return authP
}

// Zavolá cb(data) hneď a potom pri každej zmene; data = null, keď dokument ešte neexistuje.
// Keď Firebase nejde (offline, limit), skúsi to znova o 10 minút.
export async function watchLive(cb) {
  const retry = () => setTimeout(() => watchLive(cb), RETRY_MS)
  try {
    const { fs, ref } = await getDb()
    fs.onSnapshot(ref, snap => {
      if (!snap.exists() && snap.metadata.fromCache) return // len offline, nie naozaj prázdne
      cb(snap.exists() ? snap.data() : null)
    }, retry)
  } catch { retry() }
}

// ---------- spoločné počítadlá: counters/<id> = { n } ----------
// Používajú ich globálne questy a bossovia (shared-count.js). Hráč smie len pripočítať 1 až 30 naraz (stráži pravidlo).

async function countRef(id) {
  const { fs, ref } = await getDb()
  return { fs, ref: fs.doc(ref.firestore, 'counters', id) }
}

export async function addCount(id, by) {
  const c = await countRef(id)
  await c.fs.updateDoc(c.ref, { n: c.fs.increment(by) })
}

export async function getCount(id) {
  const c = await countRef(id)
  const snap = await c.fs.getDocFromServer(c.ref)
  return snap.exists() ? snap.data().n || 0 : 0
}

export async function createCount(id) {
  const c = await countRef(id)
  await withTimeout(c.fs.setDoc(c.ref, { n: 0 }))
}

export async function deleteCount(id) {
  const c = await countRef(id)
  await withTimeout(c.fs.deleteDoc(c.ref))
}

// Bez internetu by zápis čakal donekonečna → po 10 s chyba.
const withTimeout = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 10000))])

// ---------- admin ----------

export const isAdminLogged = () => admin

// Zistí, či je admin prihlásený z minula (prehliadač si to pamätá).
export async function restoreAdmin() {
  const { auth } = await getAuthKit()
  await auth.authStateReady()
  admin = !!auth.currentUser && auth.currentUser.uid === ADMIN_UID
  return admin
}

export async function loginAdmin(email, password) {
  const { au, auth } = await getAuthKit()
  const cred = await au.signInWithEmailAndPassword(auth, email, password)
  admin = cred.user.uid === ADMIN_UID
  if (!admin) { await au.signOut(auth); throw new Error('not-admin') }
}

export async function logoutAdmin() {
  const { au, auth } = await getAuthKit()
  await au.signOut(auth)
  admin = false
}

export async function saveLive(data) {
  const { fs, ref } = await getDb()
  await withTimeout(fs.setDoc(ref, data))
}

// ---------- 🤝 pozvánky: invites/<kód> = { n: koľko kamarátov sa pridalo } ----------
// Kód si vytvorí hráč sám (n: 0); nový kamarát smie pripočítať len 1 (stráži pravidlo).

async function inviteRef(code) {
  const { fs, ref } = await getDb()
  return { fs, ref: fs.doc(ref.firestore, 'invites', code) }
}

// null = dokument ešte neexistuje
export async function getInvite(code) {
  const c = await inviteRef(code)
  const snap = await withTimeout(c.fs.getDocFromServer(c.ref))
  return snap.exists() ? snap.data().n || 0 : null
}

export async function createInvite(code) {
  const c = await inviteRef(code)
  await withTimeout(c.fs.setDoc(c.ref, { n: 0 }))
}

export async function addInvite(code) {
  const c = await inviteRef(code)
  await withTimeout(c.fs.updateDoc(c.ref, { n: c.fs.increment(1) }))
}

// ---------- 🚩 nahlásené úlohy: reports/<auto> = { fen, moves, rating, reason, note, at } ----------
// Hráč smie len vytvoriť hlásenie (pravidlá strážia polia a dĺžky), čítať a mazať ich môže len admin.

async function reportsCol() {
  const { fs, ref } = await getDb()
  return { fs, col: fs.collection(ref.firestore, 'reports') }
}

export async function sendReport(r) {
  const c = await reportsCol()
  await withTimeout(c.fs.addDoc(c.col, {
    fen: String(r.fen || '').slice(0, 100), moves: String(r.moves || '').slice(0, 200), rating: parseInt(r.rating, 10) || 0,
    reason: String(r.reason || '').slice(0, 20), note: String(r.note || '').slice(0, 200), at: new Date().toISOString(),
  }))
}

export async function listReports() {
  const c = await reportsCol()
  const snap = await withTimeout(c.fs.getDocs(c.col))
  return snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => String(b.at).localeCompare(String(a.at)))
}

export async function deleteReport(id) {
  const c = await reportsCol()
  await withTimeout(c.fs.deleteDoc(c.fs.doc(c.col, id)))
}
