// 🔢 SPOLOČNÉ POČÍTADLÁ — používajú ich 🌍 globálne questy a bossovia.
// Hráči pripočítavajú k jednému číslu vo Firebase (counters/<id>.n).
// Úsporne kvôli limitom: príspevky idú spolu raz za minútu a raz za minútu sa
// načíta stav (len keď je appka na obrazovke).
// Čo urobil tento hráč, je v localStorage 'liveQuests':
//   { id: { n: moje spolu, pend: ešte neodoslané, hits: počet úderov, got: odmena prevzatá } }

import { addCount, getCount } from './firebase.js'

const SYNC_MS = 60 * 1000
const MAX_STEP = 30 // najviac naraz — rovnaký limit je v pravidlách Firebase
const KEY = 'liveQuests'

const counts = {} // posledný známy stav na serveri
const lastSync = {}
const syncing = new Set()

const load = () => JSON.parse(localStorage.getItem(KEY) || '{}')

export const mine = id => load()[id] || { n: 0, pend: 0, got: false }

export function updateMine(id, fn) {
  const all = load()
  const m = all[id] || { n: 0, pend: 0, got: false }
  fn(m)
  all[id] = m
  const keys = Object.keys(all)
  if (keys.length > 60) delete all[keys[0]]
  localStorage.setItem(KEY, JSON.stringify(all))
}

// Spoločný stav = čo vie server + moje ešte neodoslané. local = počíta sa len u mňa.
export const total = (id, local) => local ? mine(id).n : (counts[id] || 0) + mine(id).pend

// Dosiahnutý cieľ potvrdený serverom (nie len mojím odhadom).
export const reached = (id, goal, local) => (local ? mine(id).n : counts[id] || 0) >= goal

export const known = (id, local) => local || id in counts

export function contribute(id, amount, local) {
  updateMine(id, m => {
    m.n += amount
    m.hits = (m.hits || 0) + 1
    if (!local) m.pend += amount
  })
}

// true len prvýkrát
export function claimOnce(id) {
  let first = false
  updateMine(id, m => { first = !m.got; m.got = true })
  return first
}

// Volá sa každú sekundu; na server ide raz za minútu. Po konci stačí zistiť výsledok.
export function syncIfDue(id, end, goal) {
  const now = Date.now()
  if (document.hidden || syncing.has(id) || (counts[id] || 0) >= goal) return
  // posledný (rozhodujúci) kúsok pošleme skôr, nech sa na výhru nečaká
  const wait = mine(id).pend && total(id) >= goal ? 5000 : SYNC_MS
  if (lastSync[id] && (now - lastSync[id] < wait || now > end + 3 * SYNC_MS)) return
  sync(id)
}

async function sync(id) {
  syncing.add(id)
  lastSync[id] = Date.now()
  try {
    const step = Math.min(MAX_STEP, mine(id).pend)
    if (step) {
      await addCount(id, step)
      updateMine(id, m => { m.pend = Math.max(0, m.pend - step) })
      counts[id] = (counts[id] || 0) + step
    }
    counts[id] = await getCount(id)
  } catch { /* offline alebo limit — skúsi sa o minútu */ }
  syncing.delete(id)
}
