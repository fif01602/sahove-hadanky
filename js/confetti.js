import { currentTheme } from './theme.js'
import { areAnimationsOn } from './settings.js'
import { state } from './state.js'

// Efekt pri výhre z obchodu (state.equippedEffect): konfety, hviezdy, srdiečka,
// sneh, mince alebo ohňostroj. Ukážku v obchode spustí previewEffect().
const EMOJI = { xmas: ['🎁', '🎄', '⭐', '❄️', '🔔'], stars: ['⭐', '🌟', '✨'], hearts: ['💖', '💕', '❤️'], snow: ['❄️', '❅', '❆'], coins: ['🪙'], crowns: ['👑', '🏆', '✨'] }

export function launchConfetti(duration) {
  if (!areAnimationsOn()) return
  const effect = (state.equippedEffect || 'effect_confetti').replace('effect_', '')
  runEffect(effect, duration)
}

export function previewEffect(effect) {
  runEffect(effect, 2500)
}

function runEffect(effect, duration) {
  const canvas = document.getElementById('confetti-canvas')
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight
  if (effect === 'fireworks') return fireworks(canvas, ctx, duration)

  const pieces = []
  const colors = currentTheme === 'night'
    ? ['#f59e0b', '#fcd34d', '#fbbf24', '#f97316', '#fb923c', '#fde68a']
    : ['#a78bfa', '#f472b6', '#34d399', '#fbbf24', '#60a5fa', '#f87171']
  const emoji = EMOJI[effect]
  const count = emoji ? 70 : 120

  for (let i = 0; i < count; i++) {
    pieces.push({
      x: Math.random() * canvas.width,
      y: Math.random() * -canvas.height,
      w: Math.random() * 10 + 6,
      h: Math.random() * 6 + 4,
      size: Math.random() * 14 + 16,
      char: emoji ? emoji[Math.floor(Math.random() * emoji.length)] : null,
      color: colors[Math.floor(Math.random() * colors.length)],
      speed: effect === 'snow' ? Math.random() * 1.5 + 1 : Math.random() * 3 + 2,
      angle: Math.random() * 360,
      spin: effect === 'hearts' ? 0 : Math.random() * 4 - 2,
      drift: Math.random() * 2 - 1,
      wobble: Math.random() * Math.PI * 2,
    })
  }

  const end = Date.now() + duration

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    pieces.forEach(p => {
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.angle * Math.PI / 180)
      if (p.char) {
        ctx.font = p.size + 'px serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(p.char, 0, 0)
      } else {
        ctx.fillStyle = p.color
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h)
      }
      ctx.restore()
      p.y += p.speed
      p.wobble += 0.05
      p.x += p.drift + (effect === 'snow' || effect === 'hearts' ? Math.sin(p.wobble) * 0.8 : 0)
      p.angle += p.spin
    })

    if (Date.now() < end) requestAnimationFrame(draw)
    else ctx.clearRect(0, 0, canvas.width, canvas.height)
  }

  draw()
}

// Ohňostroj — niekoľko výbuchov farebných iskier po celej obrazovke
function fireworks(canvas, ctx, duration) {
  const W = canvas.width, H = canvas.height
  const sparks = []
  const palette = ['#f87171', '#fbbf24', '#34d399', '#60a5fa', '#c084fc', '#f472b6', '#fde68a']
  const bursts = Math.max(3, Math.round(duration / 450))
  let nextBurst = 0
  let fired = 0
  const end = Date.now() + duration + 1200

  function burst() {
    const x = W * (0.15 + Math.random() * 0.7)
    const y = H * (0.12 + Math.random() * 0.4)
    const color = palette[Math.floor(Math.random() * palette.length)]
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2
      const sp = 2 + Math.random() * 3
      sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 60 + Math.random() * 20, color })
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H)
    if (fired < bursts && Date.now() >= nextBurst) {
      burst()
      fired++
      nextBurst = Date.now() + 300 + Math.random() * 250
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]
      s.vx *= 0.97
      s.vy = s.vy * 0.97 + 0.06
      s.x += s.vx
      s.y += s.vy
      s.life--
      ctx.globalAlpha = Math.max(0, s.life / 80)
      ctx.fillStyle = s.color
      ctx.beginPath()
      ctx.arc(s.x, s.y, 2.4, 0, Math.PI * 2)
      ctx.fill()
      if (s.life <= 0) sparks.splice(i, 1)
    }
    ctx.globalAlpha = 1
    if (Date.now() < end && (sparks.length || fired < bursts)) requestAnimationFrame(draw)
    else ctx.clearRect(0, 0, W, H)
  }

  draw()
}
