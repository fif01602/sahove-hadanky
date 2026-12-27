// 🥂 SILVESTER 2026 → 2027 (mini event podľa dátumu, bez hodinky)
//  • 31. 12. celý deň: banner s odpočtom do polnoci; posledných 10 sekúnd veľké čísla cez celú obrazovku.
//  • O polnoci (alebo pri prvom otvorení 1. 1.): ohňostroj „Šťastný nový rok 2027!“ + darček
//    🪙 100 · 💎 10 · ikona 🥂 Silvester 2027 — každý ho dostane raz, kto hru otvorí 31. 12. – 1. 1.
// Postup je v localStorage 'silvester': { got: true }.

import { grantReward } from './promo.js'
import { itemById } from './shop.js'
import { soundAchievement } from './audio.js'
import { showAchievementPopup } from './popup.js'

export const SILV_START = '2026-12-31T00:00:00'
export const NEW_YEAR = '2027-01-01T00:00:00'
export const SILV_END = '2027-01-02T00:00:00'
const GIFT = { coins: 100, diamonds: 10, items: ['icon_silv_2027'] }

const $ = id => document.getElementById(id)
const ms = t => new Date(t).getTime()
const got = () => !!(JSON.parse(localStorage.getItem('silvester') || '{}').got)

export const isSilvesterOn = (now = Date.now()) => now >= ms(SILV_START) && now < ms(SILV_END)

let timer = null
let shown = false // ohňostroj už bežal v tomto otvorení

function pad(n) { return String(n).padStart(2, '0') }

function tick() {
  const now = Date.now()
  const b = $('silvBanner')
  if (!b) return
  if (!isSilvesterOn(now)) { b.hidden = true; return }
  b.hidden = false
  const left = ms(NEW_YEAR) - now
  if (left > 0) {
    const s = Math.ceil(left / 1000)
    b.innerHTML = `<span>🥂</span> Do Nového roka 2027 zostáva <b>${pad(Math.floor(s / 3600))}:${pad(Math.floor(s % 3600 / 60))}:${pad(s % 60)}</b>`
    b.classList.remove('done')
    if (s <= 10) bigCount(s)
  } else {
    hideBig()
    b.classList.add('done')
    b.innerHTML = got() ? '<span>🎆</span> Šťastný nový rok 2027! <span>🎉</span>' : '<span>🎆</span> Šťastný nový rok 2027! <b>Vyzdvihni si darček →</b>'
    if (!got() && !shown) startShow()
  }
}

// ---------- posledných 10 sekúnd ----------

function bigCount(s) {
  let el = $('silvCount')
  if (!el) {
    el = document.createElement('div')
    el.id = 'silvCount'
    document.body.appendChild(el)
  }
  if (el.dataset.s === String(s)) return
  el.dataset.s = s
  el.innerHTML = `<span>${s}</span>`
}
function hideBig() { const el = $('silvCount'); if (el) el.remove() }

// ---------- ohňostroj ----------

let raf = 0

export function startShow() {
  if (Date.now() < ms(NEW_YEAR) && !location.search.includes('silvester')) return
  shown = true
  let box = $('silvShow')
  if (!box) {
    box = document.createElement('div')
    box.id = 'silvShow'
    document.body.appendChild(box)
  }
  const item = itemById(GIFT.items[0]) || {}
  box.innerHTML = `<canvas></canvas>
    <div class="sv-text"><div class="sv-year">2027</div><h2>Šťastný nový rok!</h2>
    ${got() ? '<button class="sv-btn" data-sv="close">🎉 Ďakujem!</button>'
      : `<p>Darček pre teba: 🪙 ${GIFT.coins} · 💎 ${GIFT.diamonds} · ${item.value || '🥂'} ${item.name || ''}</p><button class="sv-btn" data-sv="gift">🎁 Vyzdvihnúť darček</button>`}</div>`
  box.hidden = false
  soundAchievement()
  run(box.querySelector('canvas'))
}

function closeShow() {
  cancelAnimationFrame(raf)
  const box = $('silvShow')
  if (box) box.hidden = true
  tick()
}

function claim() {
  if (got()) return closeShow()
  localStorage.setItem('silvester', JSON.stringify({ got: true }))
  const list = grantReward(GIFT, id => (itemById(id) || { name: id }).name)
  closeShow()
  showAchievementPopup({ title: '🥂 Šťastný nový rok 2027!', label: '🎆 Silvestrovský darček', desc: list.join(' · ') || 'Všetko už máš' })
}

function run(canvas) {
  cancelAnimationFrame(raf)
  const ctx = canvas.getContext('2d')
  const W = canvas.width = innerWidth, H = canvas.height = innerHeight
  const COLORS = ['#fde047', '#f472b6', '#60a5fa', '#4ade80', '#f97316', '#c084fc', '#ffffff']
  const sparks = []
  let rockets = [], last = 0
  const boom = (x, y) => {
    const c = COLORS[Math.floor(Math.random() * COLORS.length)], n = 60 + Math.floor(Math.random() * 40)
    for (let i = 0; i < n; i++) {
      const a = Math.PI * 2 * i / n, v = 2 + Math.random() * 3
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 60 + Math.random() * 30, c })
    }
  }
  const frame = t => {
    if (t - last > 450) {
      last = t
      rockets.push({ x: W * (0.15 + Math.random() * 0.7), y: H, vy: -(H / 70 + Math.random() * 3), top: H * (0.15 + Math.random() * 0.3) })
    }
    ctx.fillStyle = 'rgba(8, 6, 30, 0.22)'
    ctx.fillRect(0, 0, W, H)
    rockets = rockets.filter(r => {
      r.y += r.vy
      ctx.fillStyle = '#fff'
      ctx.fillRect(r.x - 1.5, r.y, 3, 8)
      if (r.y <= r.top) { boom(r.x, r.y); return false }
      return true
    })
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i]
      p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.vx *= 0.985; p.vy *= 0.985; p.life--
      if (p.life <= 0) { sparks.splice(i, 1); continue }
      ctx.globalAlpha = Math.min(1, p.life / 40)
      ctx.fillStyle = p.c
      ctx.fillRect(p.x, p.y, 2.5, 2.5)
    }
    ctx.globalAlpha = 1
    raf = requestAnimationFrame(frame)
  }
  raf = requestAnimationFrame(frame)
}

export function initSilvester() {
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-sv]')
    if (b) { if (b.dataset.sv === 'gift') claim(); else closeShow(); return }
    if (e.target.closest('#silvBanner') && Date.now() >= ms(NEW_YEAR)) startShow()
  })
  tick()
  timer = setInterval(tick, 250)
}
