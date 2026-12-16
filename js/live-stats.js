// 📊 POČTY HRÁČOV — anonymne: len dve čísla na deň, žiadne mená ani profily.
// Počítadlá vo Firebase (ako bossovia): counters/d<RRRRMMDD>p = hráči, ...s = vyriešené úlohy.
// Hráč smie len pripočítavať k existujúcemu počítadlu, preto ich admin panel vytvára
// na SDAYS dní dopredu a v živých dátach nechá statsUntil = posledný pripravený deň.
// Hráč = prehliadač (kto hrá na mobile aj počítači, ráta sa dvakrát). Localhost sa neráta.

import { addCount, getCount } from './firebase.js'

export const SDAYS = 60
const FLUSH_MS = 5 * 60 * 1000 // úlohy sa posielajú spolu raz za 5 minút (limit zápisov)
const MAX_STEP = 30

const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1'
let until = ''
let busy = false

export function dayKey(shift = 0) {
  const d = new Date()
  d.setDate(d.getDate() + shift)
  return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0')
}
export const statIds = day => ['d' + day + 'p', 'd' + day + 's']

export function setStatsUntil(day) {
  until = String(day || '')
  countVisit()
}

const ready = () => !isLocal && until >= dayKey()

async function countVisit() {
  const day = dayKey()
  if (!ready() || localStorage.getItem('statsDay') === day) return
  localStorage.setItem('statsDay', day) // hneď, aby sa nerátalo dvakrát
  try { await addCount(statIds(day)[0], 1) } catch { localStorage.removeItem('statsDay') }
}

// Volá live-quests.js po každej novej vyriešenej úlohe.
export function statSolve() {
  if (!isLocal) localStorage.setItem('statsPend', (parseInt(localStorage.getItem('statsPend'), 10) || 0) + 1)
}

async function flush() {
  const step = Math.min(MAX_STEP, parseInt(localStorage.getItem('statsPend'), 10) || 0)
  if (!step || busy || !ready()) return
  busy = true
  try {
    await addCount(statIds(dayKey())[1], step)
    localStorage.setItem('statsPend', Math.max(0, (parseInt(localStorage.getItem('statsPend'), 10) || 0) - step))
  } catch { /* skúsi sa nabudúce */ }
  busy = false
}

setInterval(() => { countVisit(); flush() }, FLUSH_MS)
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); else countVisit() })

// Pre admin panel: posledných n dní [{ shift, players, solves }], najnovší prvý.
export function readStats(n) {
  return Promise.all(Array.from({ length: n }, async (_, i) => {
    const [players, solves] = await Promise.all(statIds(dayKey(-i)).map(getCount))
    return { shift: -i, players, solves }
  }))
}
