// 🎡 KOLESO ŠŤASTIA — raz za deň zatočenie zadarmo (+1 počas šťastnej hodinky),
// ďalšie za 💎 (najviac PAID_PER_DAY za deň). 8 políčok s rôznou šancou.
// 🍀 jackpot = limitovaná vec, ktorá sa dá získať len z kolesa (keď máš všetky → 💎).
// Vychádza cez šťastnú hodinku (releases.js, id 'koleso').

import { state, saveAll } from './state.js'
import { getTodayString } from './utils.js'
import { onRelease, isReleased } from './releases.js'
import { activeHappyHour } from './happy-hour.js'
import { addCoins, addDiamonds, exchangeBalances } from './coins.js'
import { giveCard, ownedCount } from './album.js'
import { ALL_CARDS } from './album-data.js'
import { isEventActive } from './event.js'
import { isValentinActive } from './valentin.js'
import { itemById, renderProfile } from './shop.js'
import { launchConfetti } from './confetti.js'
import { soundCorrect, soundAchievement } from './audio.js'
import { checkAchievements } from './achievements.js'

const ID = 'koleso'
const PAID_PRICE = 5      // 💎 za ďalšie zatočenie
const PAID_PER_DAY = 3
const SPIN_MS = 4200

// Políčka v poradí na kolese (po smere hodín od vrchu). w = váha (šanca).
export const SLICES = [
  { id: 'c20',  icon: '🪙', label: '20',     color: '#f59e0b', w: 30 },
  { id: 'd3',   icon: '💎', label: '3',      color: '#0ea5e9', w: 14 },
  { id: 'c50',  icon: '🪙', label: '50',     color: '#22c55e', w: 22 },
  { id: 'card', icon: '🃏', label: 'karta',  color: '#8b5cf6', w: 10 },
  { id: 'c100', icon: '🪙', label: '100',    color: '#ef4444', w: 10 },
  { id: 'tick', icon: '🎟️', label: 'lístky', color: '#ec4899', w: 8 },
  { id: 'd10',  icon: '💎', label: '10',     color: '#2563eb', w: 4 },
  { id: 'jack', icon: '🍀', label: 'JACKPOT', color: '#16a34a', w: 2 },
]
export const JACKPOT_ITEMS = ['icon_wheel_wheel', 'icon_wheel_envelope', 'icon_wheel_pinata']
const JACKPOT_FALLBACK_DIAMONDS = 25

const $ = id => document.getElementById(id)
let rotation = 0        // aktuálne natočenie kolesa (stupne)
let spinning = false
let lastWin = ''
let tick = null

export const isWheelReleased = () => isReleased(ID)

// ---------- dnešné zatočenia ----------

function today() {
  const t = getTodayString()
  if (state.wheel.day !== t) Object.assign(state.wheel, { day: t, freeUsed: false, paid: 0 })
  return state.wheel
}

function happyId() {
  const a = activeHappyHour()
  if (!a) return null
  const h = a.list.find(h => h.bonuses.length || h.gift)
  return h ? h.id : null
}

function spinsAvailable() {
  const w = today()
  const free = w.freeUsed ? 0 : 1
  const hid = happyId()
  const bonus = hid && !(w.hhUsed || []).includes(hid) ? 1 : 0
  return { free, bonus, total: free + bonus }
}

// ---------- výhra ----------

function pickSlice() {
  const sum = SLICES.reduce((s, x) => s + x.w, 0)
  let r = Math.random() * sum
  for (let i = 0; i < SLICES.length; i++) { r -= SLICES[i].w; if (r < 0) return i }
  return 0
}

function grant(slice) {
  switch (slice.id) {
    case 'c20': addCoins(20); return '🪙 20 mincí'
    case 'c50': addCoins(50); return '🪙 50 mincí'
    case 'c100': addCoins(100); return '🪙 100 mincí'
    case 'd3': addDiamonds(3, true); return '💎 3 diamanty'
    case 'd10': addDiamonds(10, true); return '💎 10 diamantov'
    case 'card':
      if (ownedCount() === ALL_CARDS.length) { addCoins(50); return '🪙 50 mincí (album máš plný)' } // 🃏 plný album = karty nepadajú
      giveCard('🎡 Z kolesa šťastia'); return '🃏 karta do albumu'
    case 'tick':
      if (isEventActive() || isValentinActive()) {
        state.eventTickets = Math.max(state.eventTickets, 5); state.eventTicketRefillAt = 0
        if (state.val) { state.val.tickets = Math.max(state.val.tickets, 3); state.val.refillAt = 0 }
        saveAll()
        return '🎟️ plné lístky na minihru eventu'
      }
      addCoins(30); return '🪙 30 mincí (teraz nebeží event s lístkami)'
    case 'jack': {
      state.wheel.jackpots = (state.wheel.jackpots || 0) + 1
      const missing = JACKPOT_ITEMS.filter(id => !state.ownedItems.includes(id))
      if (!missing.length) { addDiamonds(JACKPOT_FALLBACK_DIAMONDS, true); return `🍀 JACKPOT! 💎 ${JACKPOT_FALLBACK_DIAMONDS} (všetky veci z kolesa už máš)` }
      const id = missing[Math.floor(Math.random() * missing.length)]
      state.ownedItems.push(id)
      saveAll(); renderProfile()
      const it = itemById(id)
      return `🍀 JACKPOT! Limitovaná vec: ${it.value} ${it.name}`
    }
  }
  return ''
}

function spin(kind) {
  if (spinning || !isWheelReleased()) return
  const w = today()
  const av = spinsAvailable()
  if (kind === 'free') {
    if (av.free) w.freeUsed = true
    else if (av.bonus) w.hhUsed = (w.hhUsed || []).concat(happyId()).slice(-20)
    else return
  } else if (kind === 'paid') {
    if (w.paid >= PAID_PER_DAY || state.diamonds < PAID_PRICE) return
    exchangeBalances(0, -PAID_PRICE)
    w.paid++
  } else return
  w.spins = (w.spins || 0) + 1
  saveAll()

  const i = pickSlice()
  const seg = 360 / SLICES.length
  // ukazovateľ je hore: cieľový uhol = stred políčka (± kúsok), plus 5 celých otáčok
  const target = 360 - (i * seg + seg / 2) + (Math.random() - 0.5) * seg * 0.6
  const newRot = rotation + 360 * 5 + ((target - rotation) % 360 + 360) % 360
  spinning = true
  lastWin = ''
  render() // ešte so starým natočením — animácia ide až odtiaľto
  rotation = newRot
  const wheel = document.querySelector('.wl-wheel')
  if (wheel) {
    void wheel.offsetWidth
    wheel.style.transition = `transform ${SPIN_MS}ms cubic-bezier(0.15, 0.9, 0.2, 1)`
    wheel.style.transform = `rotate(${newRot}deg)`
  }
  setTimeout(() => {
    spinning = false
    const slice = SLICES[i]
    lastWin = grant(slice)
    if (slice.id === 'jack' || slice.id === 'd10' || slice.id === 'c100') { launchConfetti(2500); soundAchievement() }
    else soundCorrect()
    checkAchievements()
    render()
    updateButton()
  }, SPIN_MS + 100)
}

// ---------- vykreslenie ----------

function wheelSvg() {
  const n = SLICES.length, seg = 360 / n, r = 150, cx = 160, cy = 160
  const pt = (deg, rad) => {
    const a = (deg - 90) * Math.PI / 180
    return [cx + rad * Math.cos(a), cy + rad * Math.sin(a)]
  }
  const parts = SLICES.map((s, i) => {
    const [x1, y1] = pt(i * seg, r), [x2, y2] = pt((i + 1) * seg, r)
    const mid = i * seg + seg / 2
    const [tx, ty] = pt(mid, r * 0.66)
    const [lx, ly] = pt(mid, r * 0.38)
    return `<path d="M${cx},${cy} L${x1},${y1} A${r},${r} 0 0,1 ${x2},${y2} Z" fill="${s.color}" stroke="#fff" stroke-width="3"/>
      <text x="${tx}" y="${ty}" transform="rotate(${mid} ${tx} ${ty})" text-anchor="middle" dominant-baseline="middle" font-size="26">${s.icon}</text>
      <text x="${lx}" y="${ly}" transform="rotate(${mid} ${lx} ${ly})" text-anchor="middle" dominant-baseline="middle" font-size="${s.id === 'jack' ? 11 : 15}" font-weight="800" fill="#fff">${s.label}</text>`
  }).join('')
  const dots = Array.from({ length: 16 }, (_, i) => { const [x, y] = pt(i * 22.5, r + 7); return `<circle cx="${x}" cy="${y}" r="3.5" fill="#fde68a"/>` }).join('')
  return `<svg viewBox="0 0 320 320" class="wl-svg">
    <circle cx="160" cy="160" r="158" fill="#7c2d12"/>${dots}${parts}
    <circle cx="160" cy="160" r="26" fill="#fff" stroke="#f59e0b" stroke-width="5"/>
    <text x="160" y="161" text-anchor="middle" dominant-baseline="middle" font-size="22">🎡</text></svg>`
}

function untilMidnight() {
  const d = new Date(); const m = new Date(d); m.setHours(24, 0, 0, 0)
  const t = Math.ceil((m - d) / 1000)
  return Math.floor(t / 3600) + ':' + String(Math.floor(t % 3600 / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0')
}

function render() {
  const el = $('wheelModal')
  if (!el || !el.classList.contains('open')) return
  const w = today()
  const av = spinsAvailable()
  let main
  if (spinning) main = '<button class="wl-spin" disabled>🎡 Točí sa…</button>'
  else if (av.total) main = `<button class="wl-spin" data-wl="free">🎡 ZATOČIŤ${av.bonus && !av.free ? ' · 🎉 bonus z hodinky' : ''}${av.total > 1 ? ` (${av.total}×)` : ''}</button>`
  else main = `<button class="wl-spin" disabled>Ďalšie zatočenie zadarmo o <b class="wl-left">${untilMidnight()}</b></button>`
  const paidLeft = PAID_PER_DAY - w.paid
  const paid = !spinning && !av.total
    ? (paidLeft > 0
      ? `<button class="wl-paid" data-wl="paid" ${state.diamonds < PAID_PRICE ? 'disabled' : ''}>🔄 Zatočiť ešte raz za ${PAID_PRICE} 💎 <small>(dnes ešte ${paidLeft}×)</small></button>`
      : '<p class="wl-note">Dnes si už točil dosť — príď zajtra! 🙂</p>')
    : ''
  el.innerHTML = `
    <div class="wl-head"><h2>🎡 Koleso šťastia</h2><button class="wl-close" data-wl="close" title="Zavrieť">✕</button></div>
    <div class="wl-stage">
      <div class="wl-pointer">▼</div>
      <div class="wl-wheel" style="transform:rotate(${rotation}deg)">${wheelSvg()}</div>
    </div>
    ${lastWin ? `<div class="wl-win">${lastWin}</div>` : ''}
    ${main}
    ${paid}
    <p class="wl-note">1 zatočenie zadarmo každý deň · počas 🎉 šťastnej hodinky +1 navyše · 🍀 jackpot = limitovaná vec, ktorú inde nezískaš</p>`
}

export function openWheel() {
  if (!isWheelReleased()) return
  ;['gamesMenuPanel', 'gamesMenuBackdrop'].forEach(id => { const n = $(id); if (n) n.classList.remove('open') })
  lastWin = ''
  $('wheelModal').classList.add('open')
  $('wheelBackdrop').classList.add('open')
  render()
  clearInterval(tick)
  tick = setInterval(() => { if (!spinning) { const l = document.querySelector('.wl-left'); if (l) l.textContent = untilMidnight() } }, 1000)
}

export function closeWheel() {
  if (spinning) return
  clearInterval(tick)
  $('wheelModal').classList.remove('open')
  $('wheelBackdrop').classList.remove('open')
}

function updateButton() {
  const b = $('wheelBtn')
  if (!b) return
  b.style.display = isWheelReleased() ? '' : 'none'
  const n = isWheelReleased() ? spinsAvailable().total : 0
  b.innerHTML = `🎡 Koleso šťastia${n ? ` <span class="wl-badge">${n}</span>` : ''}`
}

export function initWheel() {
  $('wheelModal').addEventListener('click', e => {
    const b = e.target.closest('[data-wl]')
    if (!b) return
    const a = b.dataset.wl
    if (a === 'close') closeWheel()
    else spin(a)
  })
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && $('wheelModal').classList.contains('open')) closeWheel()
  })
  updateButton()
  onRelease(ID, updateButton)
  setInterval(updateButton, 30 * 1000) // nový deň / šťastná hodinka → znova sa dá točiť
}
