// OHŇOSTROJ — mini update eventu (záložka v okne eventu), odomkne sa
// 25. 12. 2026 o 20:00. Rakety (výbuchy) a doplnky sa kupujú za 🎁, rakety
// sa ukladajú na odpaľovacie miesta a tlačidlom sa odpáli vlastná show.
//
// Náhľad pred vydaním: localStorage.setItem('fireworkPreview', '1')

import { state, saveAll } from './state.js'
import { soundCorrect, soundAchievement } from './audio.js'

export const FIREWORK_RELEASE = '2026-12-25T20:00:00' // miestny čas

export function isFireworkReleased() {
  return Date.now() >= new Date(FIREWORK_RELEASE).getTime() || localStorage.getItem('fireworkPreview') === '1'
}

// shape: tvar výbuchu; colors: farby iskier (náhodne sa striedajú)
const ROCKETS = [
  { id: 'fw_red',     name: 'Červená guľa',  shape: 'peony',   colors: ['#ef4444', '#f87171'], price: 1 },
  { id: 'fw_green',   name: 'Zelená guľa',   shape: 'peony',   colors: ['#22c55e', '#86efac'], price: 1 },
  { id: 'fw_blue',    name: 'Modrý prstenec', shape: 'ring',   colors: ['#3b82f6', '#93c5fd'], price: 2 },
  { id: 'fw_purple',  name: 'Fialový prstenec', shape: 'ring', colors: ['#a855f7', '#d8b4fe'], price: 2 },
  { id: 'fw_willow',  name: 'Zlatá vŕba',    shape: 'willow',  colors: ['#fbbf24', '#fde68a'], price: 2 },
  { id: 'fw_heart',   name: 'Srdce',         shape: 'heart',   colors: ['#f472b6', '#fb7185'], price: 3 },
  { id: 'fw_star',    name: 'Hviezda',       shape: 'star',    colors: ['#fde047', '#fef08a'], price: 3 },
  { id: 'fw_crackle', name: 'Praskajúca',    shape: 'crackle', colors: ['#ffffff', '#fde68a'], price: 3 },
  { id: 'fw_rainbow', name: 'Dúhová',        shape: 'peony',   colors: ['#ef4444', '#f59e0b', '#facc15', '#22c55e', '#3b82f6', '#a855f7'], price: 3 },
]

const EXTRAS = [
  { id: 'fx_stars',  name: 'Hviezdy na oblohe', emoji: '✨', price: 4 },
  { id: 'fx_moon',   name: 'Mesiac',            emoji: '🌙', price: 5 },
  { id: 'fx_city',   name: 'Mesto v pozadí',    emoji: '🏙️', price: 6 },
  { id: 'fx_finale', name: 'Veľké finále',      emoji: '💥', price: 8, desc: 'Na konci vyletia všetky rakety naraz' },
  { id: 'fx_2027',   name: 'Nápis 2027',        emoji: '🎇', price: 10, desc: 'Na konci sa na oblohe rozsvieti 2027' },
]

const SHAPE_SYMBOL = { peony: '●', ring: '◯', willow: '✺', heart: '❤', star: '★', crackle: '✦' }

// 6 odpaľovacích miest — x v % šírky scény
const PADS = [12, 27, 42, 58, 73, 88].map((x, i) => ({ id: 'p' + i, x }))

let selectedId = null
let message = ''
let anim = null // bežiaca show: { raf, ... }

const rocketById = id => ROCKETS.find(r => r.id === id)
const owned = id => state.fwOwned[id] || 0
const placedCount = id => Object.values(state.fwSlots).filter(v => v === id).length
const freeCount = id => owned(id) - placedCount(id)

// KLIKY (event.js posiela prvky s data-fw) ------------------------------

export function handleFireworkClick(el) {
  const action = el.dataset.fw
  const id = el.dataset.id
  message = ''
  if (action === 'buy') buy(id)
  else if (action === 'select') selectedId = selectedId === id ? null : id
  else if (action === 'pad') clickPad(el.dataset.pad)
  else if (action === 'toggle') {
    state.fwToggles[id] = !state.fwToggles[id]
    saveAll()
  }
  else if (action === 'launch') return 'launch' // show sa spustí po prekreslení
}

function buy(id) {
  const item = rocketById(id) || EXTRAS.find(e => e.id === id)
  if (!item || state.giftCoins < item.price) return
  const isExtra = !rocketById(id)
  if (isExtra && owned(id) > 0) return
  state.giftCoins -= item.price
  state.fwOwned[id] = owned(id) + 1
  if (isExtra) state.fwToggles[id] = true
  else selectedId = id
  message = '🎉 Kúpené: ' + item.name + (isExtra ? '' : ' — klikni na odpaľovacie miesto')
  saveAll()
  soundAchievement()
}

function clickPad(padId) {
  const current = state.fwSlots[padId]
  if (selectedId && current !== selectedId) {
    if (freeCount(selectedId) <= 0) {
      message = 'Nemáš voľnú raketu „' + rocketById(selectedId).name + '“ — kúp ďalšiu alebo niektorú zlož.'
      return
    }
    state.fwSlots[padId] = selectedId
    if (freeCount(selectedId) <= 0) selectedId = null
    saveAll()
    soundCorrect()
    return
  }
  if (current) {
    delete state.fwSlots[padId]
    saveAll()
  }
}

// VYKRESLENIE ----------------------------------------------------------

function swatchHtml(r) {
  const [c1, c2] = r.colors.length > 2 ? [r.colors[0], r.colors[4]] : r.colors
  const bg = r.colors.length > 2 ? `conic-gradient(${r.colors.join(',')},${r.colors[0]})` : `radial-gradient(circle, ${c2}, ${c1})`
  return `<span class="fw-swatch" style="background:${bg};--glow:${c1}">${SHAPE_SYMBOL[r.shape]}</span>`
}

export function fireworkTabHtml() {
  const placed = Object.keys(state.fwSlots).length
  const selected = selectedId && rocketById(selectedId)
  const hint = selected
    ? `Vyber odpaľovacie miesto pre: <b>${selected.name}</b> <button class="tree-cancel" data-fw="select" data-id="${selected.id}">Zrušiť</button>`
    : 'Klikni na <b>Pripraviť</b> a potom na odpaľovacie miesto. Klikom na raketu ju zložíš.'
  return `
    <div class="fw-stage ${selected ? 'placing' : ''}">
      <canvas id="fwCanvas"></canvas>
      ${PADS.map(padHtml).join('')}
    </div>
    <button class="event-play fw-launch" data-fw="launch" ${placed ? '' : 'disabled'}>
      ${placed ? '🎆 Odpáliť ohňostroj' : 'Najprv priprav aspoň 1 raketu'}
    </button>
    <p class="tree-hint">${hint}</p>
    ${message ? `<div class="shop-message">${message}</div>` : ''}
    <div class="tree-group">
      <div class="tree-group-head"><b>🚀 Rakety</b><span>Kupujú sa po kusoch</span></div>
      <div class="tree-items">${ROCKETS.map(rocketCardHtml).join('')}</div>
    </div>
    <div class="tree-group">
      <div class="tree-group-head"><b>✨ Doplnky</b><span>Kupujú sa raz, dajú sa vypnúť</span></div>
      <div class="tree-items">${EXTRAS.map(extraCardHtml).join('')}</div>
    </div>
  `
}

function padHtml(pad) {
  const r = state.fwSlots[pad.id] && rocketById(state.fwSlots[pad.id])
  return `
    <button class="fw-pad ${r ? 'filled' : 'empty'}" style="left:${pad.x}%"
            data-fw="pad" data-pad="${pad.id}" title="${r ? r.name + ' — klikni pre zloženie' : 'Voľné odpaľovacie miesto'}">
      ${r ? swatchHtml(r) : ''}
    </button>`
}

function rocketCardHtml(r) {
  const have = owned(r.id)
  let actions = ''
  if (freeCount(r.id) > 0) {
    actions += `<button class="tree-btn ${selectedId === r.id ? 'on' : ''}" data-fw="select" data-id="${r.id}">${selectedId === r.id ? 'Vyber miesto…' : 'Pripraviť'}</button>`
  }
  actions += `<button class="tree-btn buy" data-fw="buy" data-id="${r.id}" ${state.giftCoins >= r.price ? '' : 'disabled'}>+1 🎁 ${r.price}</button>`
  return `
    <div class="tree-card ${selectedId === r.id ? 'selected' : ''}">
      <div class="tree-card-visual">${swatchHtml(r)}</div>
      <div class="tree-card-name">${r.name}</div>
      ${have ? `<div class="tree-card-info">Voľné: ${freeCount(r.id)} / ${have}</div>` : ''}
      <div class="tree-card-actions">${actions}</div>
    </div>`
}

function extraCardHtml(e) {
  const have = owned(e.id)
  const on = !!state.fwToggles[e.id]
  const action = have
    ? `<button class="tree-btn ${on ? 'on' : ''}" data-fw="toggle" data-id="${e.id}">${on ? '✓ Zapnuté' : 'Zapnúť'}</button>`
    : `<button class="tree-btn buy" data-fw="buy" data-id="${e.id}" ${state.giftCoins >= e.price ? '' : 'disabled'}>🎁 ${e.price}</button>`
  return `
    <div class="tree-card" ${e.desc ? `title="${e.desc}"` : ''}>
      <div class="tree-card-visual"><span class="deco-emoji">${e.emoji}</span></div>
      <div class="tree-card-name">${e.name}</div>
      ${e.desc ? `<div class="tree-card-info">${e.desc}</div>` : ''}
      <div class="tree-card-actions">${action}</div>
    </div>`
}

// SCÉNA + SHOW (canvas) ------------------------------------------------

// Volá event.js po každom prekreslení záložky; launch = spustiť show.
export function afterFireworkRender(launch) {
  stopShow()
  const canvas = document.getElementById('fwCanvas')
  if (!canvas) return
  const dpr = window.devicePixelRatio || 1
  canvas.width = Math.round(canvas.clientWidth * dpr)
  canvas.height = Math.round(canvas.clientHeight * dpr)
  const bg = renderBackground(canvas.width, canvas.height)
  canvas.getContext('2d').drawImage(bg, 0, 0)
  if (launch) startShow(canvas, bg)
}

function seededStars(w, h) {
  let s = 7
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  return Array.from({ length: 70 }, () => [rnd() * w, rnd() * h * 0.7, rnd() * 1.4 + 0.3, rnd()])
}

function renderBackground(w, h) {
  const bg = document.createElement('canvas')
  bg.width = w
  bg.height = h
  const ctx = bg.getContext('2d')
  const sky = ctx.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#050816')
  sky.addColorStop(0.7, '#141a3a')
  sky.addColorStop(1, '#232a52')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)

  if (state.fwToggles.fx_stars) {
    seededStars(w, h).forEach(([x, y, r, a]) => {
      ctx.fillStyle = `rgba(255,255,255,${0.4 + a * 0.6})`
      ctx.beginPath()
      ctx.arc(x, y, r * (w / 400), 0, Math.PI * 2)
      ctx.fill()
    })
  }
  if (state.fwToggles.fx_moon) {
    const mx = w * 0.84, my = h * 0.16, mr = w * 0.06
    ctx.fillStyle = '#fef3c7'
    ctx.shadowColor = '#fef3c7'
    ctx.shadowBlur = mr
    ctx.beginPath()
    ctx.arc(mx, my, mr, 0, Math.PI * 2)
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.fillStyle = '#0a0f26'
    ctx.beginPath()
    ctx.arc(mx + mr * 0.45, my - mr * 0.2, mr * 0.9, 0, Math.PI * 2)
    ctx.fill()
  }
  if (state.fwToggles.fx_city) {
    let s = 3
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    let x = 0
    while (x < w) {
      const bw = w * (0.05 + rnd() * 0.06)
      const bh = h * (0.08 + rnd() * 0.18)
      ctx.fillStyle = '#0b1026'
      ctx.fillRect(x, h * 0.86 - bh, bw, bh)
      ctx.fillStyle = 'rgba(253, 224, 71, 0.75)'
      for (let wy = h * 0.86 - bh + 6; wy < h * 0.86 - 6; wy += h * 0.035) {
        for (let wx = x + 4; wx < x + bw - 6; wx += w * 0.02) {
          if (rnd() > 0.55) ctx.fillRect(wx, wy, w * 0.008, h * 0.012)
        }
      }
      x += bw + 1
    }
  }
  // zem
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(0, h * 0.86, w, h * 0.14)
  ctx.fillStyle = 'rgba(255,255,255,0.08)'
  ctx.fillRect(0, h * 0.86, w, 2)
  return bg
}

function stopShow() {
  if (anim) cancelAnimationFrame(anim.raf)
  anim = null
}

// Rýchlosti iskier podľa tvaru výbuchu (jednotka = 1, násobí sa veľkosťou scény)
function burstVelocities(shape, n) {
  const out = []
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2
    if (shape === 'ring') out.push([Math.cos(t), Math.sin(t)])
    else if (shape === 'heart') {
      const x = 16 * Math.sin(t) ** 3
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)
      out.push([x / 17, -y / 17])
    } else if (shape === 'star') {
      // obrys 5-cípej hviezdy: striedanie vonkajšieho a vnútorného polomeru
      const seg = (i / n) * 10
      const k = Math.floor(seg), f = seg - k
      const p = j => {
        const r = j % 2 === 0 ? 1 : 0.42
        const a = (j / 10) * Math.PI * 2 - Math.PI / 2
        return [Math.cos(a) * r, Math.sin(a) * r]
      }
      const [x1, y1] = p(k), [x2, y2] = p(k + 1)
      out.push([x1 + (x2 - x1) * f, y1 + (y2 - y1) * f])
    } else {
      const a = Math.random() * Math.PI * 2
      const sp = 0.35 + Math.random() * 0.65
      out.push([Math.cos(a) * sp, Math.sin(a) * sp])
    }
  }
  return out
}

// Pozície bodov nápisu „2027“ (vzorkované z textu na skrytom canvase)
function textPoints(text, w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.font = `bold ${Math.round(h * 0.22)}px Arial, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, w / 2, h * 0.3)
  const data = ctx.getImageData(0, 0, w, h).data
  const step = Math.max(4, Math.round(w / 110))
  const pts = []
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      if (data[(y * w + x) * 4 + 3] > 128) pts.push([x, y])
    }
  }
  return pts
}

function startShow(canvas, bg) {
  const ctx = canvas.getContext('2d')
  const W = canvas.width, H = canvas.height
  const unit = W / 400 // mierka podľa veľkosti scény
  const rockets = []   // stúpajúce rakety
  const sparks = []    // iskry výbuchov
  const queue = []     // { frame, pad, rocket } alebo { frame, text: true }
  let frame = 0

  const filled = PADS.filter(p => state.fwSlots[p.id])
  filled.forEach((p, i) => queue.push({ frame: i * 40, pad: p, rocket: rocketById(state.fwSlots[p.id]) }))
  let last = (filled.length - 1) * 40
  if (state.fwToggles.fx_finale) {
    last += 110
    filled.forEach((p, i) => queue.push({ frame: last + i * 4, pad: p, rocket: rocketById(state.fwSlots[p.id]) }))
  }
  if (state.fwToggles.fx_2027) queue.push({ frame: last + 80, text: true })

  function launch(pad, rocket) {
    const x = (pad.x / 100) * W
    const targetY = H * (0.18 + Math.random() * 0.22)
    rockets.push({ x, y: H * 0.86, vy: -(H * 0.86 - targetY) / 45, frames: 45, rocket, sway: (Math.random() - 0.5) * unit * 0.3 })
  }

  function explode(x, y, rocket) {
    const shape = rocket.shape
    const n = shape === 'ring' || shape === 'heart' || shape === 'star' ? 70 : 90
    const speed = unit * (shape === 'willow' ? 2.2 : 3.2)
    burstVelocities(shape, n).forEach(([vx, vy]) => {
      sparks.push({
        x, y,
        vx: vx * speed, vy: vy * speed,
        life: shape === 'willow' ? 110 : 70 + Math.random() * 20,
        max: shape === 'willow' ? 110 : 90,
        color: rocket.colors[Math.floor(Math.random() * rocket.colors.length)],
        drag: shape === 'willow' ? 0.975 : 0.965,
        gravity: unit * (shape === 'willow' ? 0.05 : 0.035),
        crackle: shape === 'crackle',
        trail: [],
      })
    })
  }

  function writeText() {
    const pts = textPoints('2027', W, H)
    const cx = W / 2, cy = H * 0.3
    pts.forEach(([tx, ty]) => {
      sparks.push({ x: cx, y: cy, tx, ty, t: 0, life: 150, max: 150, color: Math.random() > 0.5 ? '#fde047' : '#fbbf24', trail: [], text: true })
    })
  }

  function tick() {
    for (let i = queue.length - 1; i >= 0; i--) {
      if (queue[i].frame === frame) {
        const q = queue.splice(i, 1)[0]
        if (q.text) writeText()
        else launch(q.pad, q.rocket)
      }
    }

    ctx.globalCompositeOperation = 'source-over'
    ctx.drawImage(bg, 0, 0)
    ctx.globalCompositeOperation = 'lighter'

    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i]
      r.y += r.vy
      r.x += r.sway
      r.frames--
      ctx.fillStyle = '#fde68a'
      ctx.beginPath()
      ctx.arc(r.x, r.y, unit * 1.6, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = 'rgba(251, 146, 60, 0.5)'
      ctx.fillRect(r.x - unit * 0.6, r.y, unit * 1.2, unit * 8)
      if (r.frames <= 0) {
        explode(r.x, r.y, r.rocket)
        rockets.splice(i, 1)
      }
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i]
      p.trail.push([p.x, p.y])
      if (p.trail.length > 5) p.trail.shift()
      if (p.text) {
        p.t = Math.min(1, p.t + 0.04)
        const e = 1 - (1 - p.t) ** 3
        p.x = W / 2 + (p.tx - W / 2) * e
        p.y = H * 0.3 + (p.ty - H * 0.3) * e
      } else {
        p.vx *= p.drag
        p.vy = p.vy * p.drag + p.gravity
        p.x += p.vx
        p.y += p.vy
      }
      p.life--
      const alpha = Math.max(0, p.life / p.max)
      const flicker = p.crackle && p.life < 40 ? (Math.random() > 0.5 ? 1 : 0.1) : 1
      ctx.globalAlpha = alpha * flicker
      ctx.strokeStyle = p.color
      ctx.lineWidth = unit * 1.3
      ctx.beginPath()
      p.trail.forEach(([tx, ty], k) => (k ? ctx.lineTo(tx, ty) : ctx.moveTo(tx, ty)))
      ctx.lineTo(p.x, p.y)
      ctx.stroke()
      ctx.globalAlpha = 1
      if (p.life <= 0) sparks.splice(i, 1)
    }
    ctx.globalCompositeOperation = 'source-over'

    frame++
    if (queue.length || rockets.length || sparks.length) {
      anim.raf = requestAnimationFrame(tick)
    } else {
      ctx.drawImage(bg, 0, 0)
      anim = null
    }
  }

  anim = { raf: requestAnimationFrame(tick) }
}
