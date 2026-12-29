// ⏱️ ŽIVÉ TIMERY — odpočítavanie, ktoré admin spustí v paneli (karta Timer).
//   { id, icon, text, done, at, place }
//   place: 'top'    → pásik nad šachovnicou
//          'corner' → malé okienko vpravo hore
//          'full'   → pásik hore + poslednú minútu veľké odpočítavanie cez celú obrazovku
// Po nule sa 5 minút ukazuje text „done“ (napr. „Je to tu! 🎉“), potom timer zmizne.

export const TIMER_PLACES = {
  top:    { icon: '⬆️', name: 'Nad šachovnicou', desc: 'pásik hore, vidno ho stále' },
  corner: { icon: '↗️', name: 'Vpravo hore', desc: 'malé okienko v rohu, nezavadzia' },
  full:   { icon: '🖥️', name: 'Cez celú obrazovku', desc: 'pásik hore + poslednú minútu veľké čísla na celej obrazovke' },
}
export const TIMER_ICONS = ['🚀', '🎉', '🐉', '👑', '⚔️', '🎁', '⏰', '🎆', '🌟', '🔥']
const AFTER_MS = 5 * 60 * 1000
const BIG_MS = 60 * 1000

let timers = []
const $ = id => document.getElementById(id)
const msOf = t => new Date(t).getTime()
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

export function setTimers(list) {
  timers = (list || []).filter(t => t && t.id && t.at && TIMER_PLACES[t.place])
  render()
}

export function fmtCountdown(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60)
  const hms = `${h}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
  return d ? `${d} d ${hms}` : hms
}

// Jeden timer ako HTML (používa ho aj náhľad v admin paneli).
export function timerHtml(t, now = Date.now()) {
  const left = msOf(t.at) - now
  if (left <= 0) return `<span class="lt-icon">${esc(t.icon)}</span><b>${esc(t.done || 'Je to tu! 🎉')}</b>`
  return `<span class="lt-icon">${esc(t.icon)}</span><span class="lt-text">${esc(t.text)}</span><b class="lt-time">${fmtCountdown(left)}</b>`
}

function render() {
  const now = Date.now()
  const on = timers.filter(t => now < msOf(t.at) + AFTER_MS).sort((a, b) => msOf(a.at) - msOf(b.at))
  const top = on.filter(t => t.place !== 'corner'), corner = on.filter(t => t.place === 'corner')
  fill('liveTimers', top, now)
  fill('liveTimerCorner', corner, now)
  // veľké odpočítavanie: najbližší 'full' timer v poslednej minúte
  const big = on.find(t => t.place === 'full' && msOf(t.at) - now > 0 && msOf(t.at) - now <= BIG_MS)
  const ov = $('liveTimerFull')
  if (!ov) return
  if (!big || ov.dataset.closed === big.id) { ov.hidden = true; return }
  ov.hidden = false
  const s = Math.ceil((msOf(big.at) - now) / 1000)
  ov.innerHTML = `<button class="ltf-x" data-ltf="${esc(big.id)}" title="Zavrieť">✕</button>
    <div class="ltf-icon">${esc(big.icon)}</div><div class="ltf-text">${esc(big.text)}</div><div class="ltf-num ${s <= 10 ? 'last' : ''}">${s}</div>`
}

function fill(id, list, now) {
  const el = $(id)
  if (!el) return
  el.hidden = !list.length
  el.innerHTML = list.map(t => `<div class="lt ${msOf(t.at) <= now ? 'lt-done' : ''}">${timerHtml(t, now)}</div>`).join('')
}

export function initTimers() {
  const ov = $('liveTimerFull')
  if (ov) ov.addEventListener('click', e => { const b = e.target.closest('[data-ltf]'); if (b) { ov.dataset.closed = b.dataset.ltf; ov.hidden = true } })
  setInterval(render, 1000)
}
