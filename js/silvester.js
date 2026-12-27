// 🥂 SILVESTER 2026 → 2027 (mini event podľa dátumu, bez hodinky)
//  • 31. 12. celý deň: banner s odpočtom do polnoci; posledných 10 sekúnd veľké čísla cez celú obrazovku.
//  • 31. 12. 20:00 – 0:00: 🎆 SPOLOČNÝ OHŇOSTROJ — každá vyriešená úloha = 1 💧 kvapka do
//    spoločného počítadla vo Firebase (counters/silv2027, vytvorí ho admin panel). Cieľ 500 kvapiek.
//  • O polnoci (alebo pri prvom otvorení 1. 1.): ohňostroj „Šťastný nový rok 2027!“ + darček.
//    Plný ohňostroj = veľký; kto pomohol, dostane väčší darček (+ ikona 🎆 Ohňostrojár).
//    Neplný = menší ohňostroj a základný darček.
// Postup je v localStorage 'silvester': { got: true } a kvapky v 'liveQuests' (shared-count.js).

import { grantReward } from './promo.js'
import { itemById } from './shop.js'
import { soundAchievement } from './audio.js'
import { showAchievementPopup } from './popup.js'
import { mine, total, reached, known, contribute, syncIfDue } from './shared-count.js'

export const SILV_START = '2026-12-31T00:00:00'
export const NEW_YEAR = '2027-01-01T00:00:00'
export const SILV_END = '2027-01-02T00:00:00'
export const FILL_START = '2026-12-31T20:00:00'
export const SILV_COUNTER = 'silv2027'
export const DROPS = 500
const GIFT = { coins: 100, diamonds: 10, items: ['icon_silv_2027'] }
const BIG_GIFT = { coins: 200, diamonds: 20, items: ['icon_silv_2027', 'icon_silv_fire'] }

const $ = id => document.getElementById(id)
const ms = t => new Date(t).getTime()
const got = () => !!(JSON.parse(localStorage.getItem('silvester') || '{}').got)

export const isSilvesterOn = (now = Date.now()) => now >= ms(SILV_START) && now < ms(SILV_END)
const isFilling = (now = Date.now()) => now >= ms(FILL_START) && now < ms(NEW_YEAR)
const isFull = () => reached(SILV_COUNTER, DROPS)
const helped = () => mine(SILV_COUNTER).n > 0
const giftOf = () => isFull() && helped() ? BIG_GIFT : GIFT

// Volá live-quests.js po každej vyriešenej úlohe: 1 úloha = 1 💧
export function silvesterSolve() {
  if (!isFilling()) return
  contribute(SILV_COUNTER, 1)
  tick()
}

let timer = null
let shown = false // ohňostroj už bežal v tomto otvorení
const loadedAt = Date.now()

function fillHtml(now) {
  if (now < ms(FILL_START)) return '<div class="sv-fill sv-soon">🎆 O <b>20:00</b> začneme všetci spolu plniť ohňostroj — každá úloha = 1 💧</div>'
  const n = total(SILV_COUNTER), my = mine(SILV_COUNTER).n
  const full = n >= DROPS
  return `<div class="sv-fill">🎆 Plníme ohňostroj: <i class="sv-bar"><i style="width:${Math.min(100, n / DROPS * 100)}%"></i></i>
    <b>💧 ${known(SILV_COUNTER) ? n : '…'} / ${DROPS}</b>${full ? ' · plný! 🎉' : ''}${my ? ` · tvoje: ${my}` : ' · vyrieš úlohu a pridaj kvapku!'}</div>`
}

function pad(n) { return String(n).padStart(2, '0') }

function tick() {
  const now = Date.now()
  const b = $('silvBanner')
  if (!b) return
  if (!isSilvesterOn(now)) { b.hidden = true; return }
  b.hidden = false
  const left = ms(NEW_YEAR) - now
  if (now >= ms(FILL_START)) syncIfDue(SILV_COUNTER, ms(NEW_YEAR), Infinity)
  if (left > 0) {
    const s = Math.ceil(left / 1000)
    const clock = `<span>🥂</span> Do Nového roka 2027 zostáva <b>${pad(Math.floor(s / 3600))}:${pad(Math.floor(s % 3600 / 60))}:${pad(s % 60)}</b>`
    b.innerHTML = clock + fillHtml(now)
    b.classList.remove('done')
    if (s <= 10) bigCount(s)
  } else {
    hideBig()
    b.classList.add('done')
    b.innerHTML = got() ? '<span>🎆</span> Šťastný nový rok 2027! <span>🎉</span>' : '<span>🎆</span> Šťastný nový rok 2027! <b>Vyzdvihni si darček →</b>'
    // počkáme na konečný stav ohňostroja (najviac 8 s), nech vieme, či bol plný
    if (!got() && !shown && (known(SILV_COUNTER) || now - Math.max(loadedAt, ms(NEW_YEAR)) > 8000)) startShow()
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
  const g = giftOf(), full = isFull(), n = total(SILV_COUNTER)
  const icons = g.items.map(id => { const it = itemById(id) || {}; return `${it.value || ''} ${it.name || ''}` }).join(' · ')
  const line = !known(SILV_COUNTER) ? '' : full
    ? `<p class="sv-res">🎆 Spolu sme naplnili ohňostroj: 💧 ${n} / ${DROPS}!${helped() ? ` Ty si pridal ${mine(SILV_COUNTER).n} 💧 — ďakujeme!` : ''}</p>`
    : `<p class="sv-res">Ohňostroj sa naplnil len na 💧 ${n} / ${DROPS}… aj tak Šťastný nový rok!</p>`
  box.innerHTML = `<canvas></canvas>
    <div class="sv-text"><div class="sv-year">2027</div><h2>Šťastný nový rok!</h2>${line}
    ${got() ? '<button class="sv-btn" data-sv="close">🎉 Ďakujem!</button>'
      : `<p>Darček pre teba: 🪙 ${g.coins} · 💎 ${g.diamonds} · ${icons}</p><button class="sv-btn" data-sv="gift">🎁 Vyzdvihnúť darček</button>`}</div>`
  box.hidden = false
  soundAchievement()
  run(box.querySelector('canvas'), full || !known(SILV_COUNTER))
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
  const list = grantReward(giftOf(), id => (itemById(id) || { name: id }).name)
  closeShow()
  showAchievementPopup({ title: '🥂 Šťastný nový rok 2027!', label: '🎆 Silvestrovský darček', desc: list.join(' · ') || 'Všetko už máš' })
}

function run(canvas, big) {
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
    if (t - last > (big ? 220 : 900)) {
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
