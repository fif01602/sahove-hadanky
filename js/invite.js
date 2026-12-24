// 🤝 POZVI KAMARÁTA
//  • Každý hráč má svoj kód (8 znakov) a odkaz …/?pozvi=KÓD. Odkaz je aj v každom zdieľanom výsledku.
//  • Nový hráč, ktorý príde cez odkaz (má vyriešené najviac 3 úlohy), dostane po 10 úlohách
//    uvítaciu odmenu a kamarátovi pripočíta +1 vo Firebase (invites/<kód>.n — smie len +1).
//  • Pozývajúci si raz za 6 hodín (a pri otvorení okna) prečíta svoje číslo a dostane odmenu
//    za každého nového kamaráta (najviac 10) + odznaky za 1, 3 a 10 kamarátov.
// Čo vie tento hráč, je v localStorage 'invite': { code, made, by, n, sent, friends, last }
// Vychádza cez šťastnú hodinku (releases.js, id 'pozvi').

import { state } from './state.js'
import { onRelease, isReleased } from './releases.js'
import { getInvite, createInvite, addInvite } from './firebase.js'
import { grantReward } from './promo.js'
import { itemById } from './shop.js'
import { showAchievementPopup } from './popup.js'
import { soundAchievement } from './audio.js'
import { launchConfetti } from './confetti.js'
import { shareText, SITE_URL } from './share.js'

const ID = 'pozvi'
const KEY = 'invite'
const NEED = 10          // koľko úloh musí nový kamarát vyriešiť
const NEW_MAX = 3        // za nového hráča sa ráta, kto má vyriešené najviac toľko úloh
const MAX_FRIENDS = 10   // za koľkých kamarátov je odmena
const CHECK_MS = 6 * 3600000
const CODE_RE = /^[a-z0-9]{8}$/

export const WELCOME = { coins: 100, diamonds: 5, items: ['icon_invite_hello'] }
export const PER_FRIEND = { coins: 50, diamonds: 5 }
const BADGES = [
  { at: 1, item: 'icon_invite_friend' },
  { at: 3, item: 'icon_invite_star' },
  { at: 10, item: 'icon_invite_crown' },
]

const $ = id => document.getElementById(id)
const load = () => JSON.parse(localStorage.getItem(KEY) || '{}')
const save = v => localStorage.setItem(KEY, JSON.stringify(v))
const itemName = id => (itemById(id) || { name: id }).name

export const isInviteReleased = () => isReleased(ID)

function myCode() {
  const v = load()
  if (!CODE_RE.test(v.code || '')) {
    const abc = 'abcdefghjkmnpqrstuvwxyz23456789'
    const r = crypto.getRandomValues(new Uint8Array(8))
    v.code = Array.from(r, x => abc[x % abc.length]).join('')
    v.made = false
    save(v)
  }
  return v.code
}

// Dokument invites/<kód> musí existovať skôr, než kamarát príde.
let making = null
function ensureDoc() {
  if (load().made) return Promise.resolve(true)
  making = making || (async () => {
    const code = myCode()
    try {
      if (await getInvite(code) === null) await createInvite(code)
      const v = load(); v.made = true; save(v)
      return true
    } catch { return false } finally { making = null }
  })()
  return making
}

// Do zdieľaných textov: odkaz s mojím kódom (keď je update vonku).
export function inviteLink() {
  if (!isInviteReleased()) return SITE_URL
  ensureDoc()
  return SITE_URL + '?pozvi=' + myCode()
}
export const inviteParam = () => isInviteReleased() ? (ensureDoc(), '&pozvi=' + myCode()) : ''

// ---------- nový hráč ----------

function readLink() {
  const params = new URLSearchParams(location.search)
  const code = (params.get('pozvi') || '').toLowerCase()
  if (!code) return
  params.delete('pozvi')
  const q = params.toString()
  history.replaceState(null, '', location.pathname + (q ? '?' + q : '') + location.hash)
  const v = load()
  if (!CODE_RE.test(code) || code === v.code || v.by) return
  if ((state.solvedPuzzleIds || []).length > NEW_MAX) return
  v.by = code
  v.n = 0
  save(v)
  welcomeNote = true
}

let welcomeNote = false

// Volá live-quests.js po každej vyriešenej úlohe.
export function inviteSolve() {
  const v = load()
  if (!v.by || v.sent) return
  v.n = (v.n || 0) + 1
  save(v)
  if (v.n >= NEED) sendFriend()
}

let sending = false
async function sendFriend() {
  if (sending || !isInviteReleased()) return
  const v = load()
  if (!v.by || v.sent || (v.n || 0) < NEED) return
  sending = true
  try {
    await addInvite(v.by)
  } catch (e) {
    // kód neexistuje → kamarátovi sa nedá pripočítať, uvítaciu odmenu dostane aj tak
    if (!e || e.code !== 'not-found') { sending = false; return }
  }
  const w = load(); w.sent = true; save(w)
  sending = false
  const got = grantReward(WELCOME, itemName)
  soundAchievement()
  launchConfetti()
  showAchievementPopup({ title: '🤝 Vitaj medzi nami!', label: '🎁 Vyriešil si ' + NEED + ' úloh — kamarát dostal odmenu', desc: got.join(' · ') })
  render()
}

// ---------- pozývajúci ----------

let checking = false
let lastError = false

async function checkFriends(force) {
  if (!isInviteReleased() || checking) return
  const v = load()
  if (!v.made || (!force && Date.now() - (v.last || 0) < CHECK_MS)) return
  checking = true
  try {
    const n = await getInvite(v.code)
    lastError = false
    const w = load()
    w.last = Date.now()
    w.count = Math.max(w.count || 0, n || 0)
    const reach = Math.min(MAX_FRIENDS, w.count)
    const add = reach - (w.friends || 0)
    if (add > 0) {
      const items = BADGES.filter(b => reach >= b.at && (w.friends || 0) < b.at).map(b => b.item)
      w.friends = reach
      save(w)
      const got = grantReward({ coins: PER_FRIEND.coins * add, diamonds: PER_FRIEND.diamonds * add, items }, itemName)
      soundAchievement()
      launchConfetti()
      showAchievementPopup({
        title: add === 1 ? '🤝 Pridal sa kamarát!' : `🤝 Pridali sa ${add} kamaráti!`,
        label: `🤝 Spolu ${reach} ${reach === 1 ? 'kamarát' : reach < 5 ? 'kamaráti' : 'kamarátov'} cez tvoj odkaz`,
        desc: got.join(' · '),
      })
    } else save(w)
  } catch { lastError = true }
  checking = false
  render()
}

// ---------- okno ----------

const fr = n => n === 1 ? 'kamarát' : n >= 2 && n <= 4 ? 'kamaráti' : 'kamarátov'
let message = ''

function html() {
  const v = load()
  const link = SITE_URL + '?pozvi=' + myCode()
  const friends = v.friends || 0
  const people = Array.from({ length: MAX_FRIENDS }, (_, i) => `<span class="iv-p ${i < friends ? 'on' : ''}">${i < friends ? '🧑' : '·'}</span>`).join('')
  const badges = BADGES.map(b => {
    const it = itemById(b.item) || {}
    const have = state.ownedItems.includes(b.item)
    return `<div class="iv-badge ${have ? 'on' : ''}"><span>${it.value || '?'}</span><b>${it.name || ''}</b><small>${b.at} ${fr(b.at)}</small></div>`
  }).join('')
  const mine = v.by && !v.sent ? `
    <div class="iv-new">👋 Pozval ťa kamarát! Vyrieš ešte <b>${Math.max(0, NEED - (v.n || 0))}</b> ${NEED - (v.n || 0) === 1 ? 'úlohu' : 'úloh'} a obaja dostanete odmenu.
      <div class="iv-bar"><div style="width:${Math.min(100, (v.n || 0) / NEED * 100)}%"></div></div></div>` : ''
  return `
    <div class="iv-head"><h2>🤝 Pozvi kamaráta</h2><button class="iv-close" data-iv="close" title="Zavrieť">✕</button></div>
    ${mine}
    <p class="iv-intro">Pošli kamarátovi svoj odkaz. Keď cez neho príde a vyrieši <b>${NEED} úloh</b>, dostanete odmenu <b>obaja</b>!</p>
    <div class="iv-rewards">
      <div><span>🙋 Ty za každého</span><b>🪙 ${PER_FRIEND.coins} + 💎 ${PER_FRIEND.diamonds}</b></div>
      <div><span>🧑 Kamarát</span><b>🪙 ${WELCOME.coins} + 💎 ${WELCOME.diamonds} + ${(itemById(WELCOME.items[0]) || {}).value || ''}</b></div>
    </div>
    <div class="iv-link"><input readonly value="${link}" id="ivLink"><button data-iv="copy">📋</button></div>
    <button class="mx-primary iv-send" data-iv="share">📤 Poslať odkaz kamarátom</button>
    ${message ? `<div class="iv-msg">${message}</div>` : ''}
    <div class="quest-group-label">Pridali sa: ${friends} / ${MAX_FRIENDS}</div>
    <div class="iv-people">${people}</div>
    ${lastError ? '<p class="iv-note">⚠️ Nepodarilo sa načítať kamarátov — skús to neskôr (treba internet).</p>' : ''}
    <div class="quest-group-label">Odznaky</div>
    <div class="iv-badges">${badges}</div>
    <p class="iv-note">Kamarát sa ráta, len keď je v hre nový a príde cez tvoj odkaz. Stav sa obnoví pri otvorení tohto okna.</p>`
}

function render() {
  const el = $('inviteModal')
  if (el && el.classList.contains('open')) el.innerHTML = html()
  updateButton()
}

function updateButton() {
  const b = $('inviteBtn')
  if (!b) return
  b.style.display = isInviteReleased() ? '' : 'none'
  const f = load().friends || 0
  b.textContent = '🤝 Pozvi kamaráta' + (f ? ` · ${f}` : '')
}

export function openInvite() {
  if (!isInviteReleased()) return
  ;['gamesMenuPanel', 'gamesMenuBackdrop'].forEach(id => { const n = $(id); if (n) n.classList.remove('open') })
  message = ''
  $('inviteModal').classList.add('open')
  $('inviteBackdrop').classList.add('open')
  render()
  ensureDoc().then(ok => { if (ok) checkFriends(Date.now() - (load().last || 0) > 60000) })
}

export function closeInvite() {
  $('inviteModal').classList.remove('open')
  $('inviteBackdrop').classList.remove('open')
}

export function initInvite() {
  readLink()
  const modal = $('inviteModal')
  modal.addEventListener('click', async e => {
    const b = e.target.closest('[data-iv]')
    if (!b) return
    const a = b.dataset.iv
    if (a === 'close') return closeInvite()
    await ensureDoc()
    const link = SITE_URL + '?pozvi=' + myCode()
    if (a === 'copy') {
      try { await navigator.clipboard.writeText(link); message = '✅ Odkaz skopírovaný — pošli ho kamarátovi.' } catch { $('ivLink').select(); message = 'Skopíruj odkaz (Ctrl+C).' }
      render()
    } else if (a === 'share') {
      shareText(`♟ Hráš šach? Skús Šachové úlohy — hádanky, bossovia, maznáčik a eventy!\nKeď vyriešiš ${NEED} úloh, dostaneme obaja odmenu 🎁\n${link}`, b)
    }
  })
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modal.classList.contains('open')) closeInvite()
  })
  updateButton()
  onRelease(ID, () => {
    updateButton()
    sendFriend()
    if (load().made) checkFriends(false)
    if (welcomeNote) {
      welcomeNote = false
      showAchievementPopup({ title: '👋 Pozval ťa kamarát!', label: `🎁 Vyrieš ${NEED} úloh a obaja dostanete odmenu`, desc: `🪙 ${WELCOME.coins} · 💎 ${WELCOME.diamonds} · ${itemName(WELCOME.items[0])}` })
    }
  })
  setInterval(() => { if (isInviteReleased()) checkFriends(false) }, 30 * 60000)
}
