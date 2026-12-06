import { currentTheme } from './theme.js'
import { areAnimationsOn } from './settings.js'

export function launchConfetti(duration) {
  if (!areAnimationsOn()) return
  const canvas = document.getElementById('confetti-canvas')
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight

  const pieces = []
  const colors = currentTheme === 'night'
    ? ['#f59e0b', '#fcd34d', '#fbbf24', '#f97316', '#fb923c', '#fde68a']
    : ['#a78bfa', '#f472b6', '#34d399', '#fbbf24', '#60a5fa', '#f87171']

  for (let i = 0; i < 120; i++) {
    pieces.push({
      x: Math.random() * canvas.width,
      y: Math.random() * -canvas.height,
      w: Math.random() * 10 + 6,
      h: Math.random() * 6 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      speed: Math.random() * 3 + 2,
      angle: Math.random() * 360,
      spin: Math.random() * 4 - 2,
      drift: Math.random() * 2 - 1
    })
  }

  const end = Date.now() + duration

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    pieces.forEach(p => {
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.angle * Math.PI / 180)
      ctx.fillStyle = p.color
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h)
      ctx.restore()
      p.y += p.speed
      p.x += p.drift
      p.angle += p.spin
    })

    if (Date.now() < end) {
      requestAnimationFrame(draw)
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
    }
  }

  draw()
}
