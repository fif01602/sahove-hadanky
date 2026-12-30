import { state, saveAll } from './state.js'
import { checkAchievements } from './achievements.js'
import { checkRatingMilestones } from './rating-milestones.js'

export function calcElo(playerRating, puzzleRating, won) {
  const K = 32
  const expected = 1 / (1 + Math.pow(10, (puzzleRating - playerRating) / 400))
  const result = won ? 1 : 0
  const change = Math.round(K * (result - expected))
  return change
}

export function displayPlayerRating() {
  document.getElementById('playerRating').innerHTML = '🏆 Rating: ' + state.playerRating
}

// gainFactor zmenšuje len zisk (napr. 0.5 po nápovede), stratu nikdy.
export function updatePlayerRating(won, gainFactor = 1) {
  const puzzleRating = parseInt(state.currentPuzzle.rating)
  let change = calcElo(state.playerRating, puzzleRating, won)
  if (change > 0) change = Math.round(change * gainFactor)
  state.playerRating = Math.max(0, state.playerRating + change)
  state.ratingHistory.push(state.playerRating)
  const sign = change >= 0 ? '+' : ''
  document.getElementById('playerRating').innerHTML =
    '🏆 Rating: ' + state.playerRating +
    ' <span style="color:' + (change >= 0 ? 'green' : 'red') + '">' +
    sign + change + '</span>'
  saveAll()
  checkAchievements()
  checkRatingMilestones() // 📈 oslava pri 1100, 1200, …
}

export function toggleGraph() {
  const graphEl = document.getElementById('ratingGraph')
  if (graphEl.style.display === 'none' || graphEl.style.display === '') {
    graphEl.style.display = 'block'
    drawRatingGraph()
  } else {
    graphEl.style.display = 'none'
  }
}

export function drawRatingGraph() {
  const canvas = document.getElementById('graphCanvas')
  const ctx = canvas.getContext('2d')
  const W = canvas.width
  const H = canvas.height
  const pad = 50

  ctx.clearRect(0, 0, W, H)

  const data = state.ratingHistory
  if (data.length < 2) {
    ctx.fillStyle = 'rgba(255,255,255,0.5)'
    ctx.font = '16px Arial'
    ctx.textAlign = 'center'
    ctx.fillText('Zatiaľ málo dát — zahraj viac puzzle!', W / 2, H / 2)
    return
  }

  const minVal = Math.min(...data) - 50
  const maxVal = Math.max(...data) + 50
  const xStep = (W - pad * 2) / (data.length - 1)

  function toX(i) { return pad + i * xStep }
  function toY(v) { return H - pad - ((v - minVal) / (maxVal - minVal)) * (H - pad * 2) }

  ctx.strokeStyle = 'rgba(255,255,255,0.08)'
  ctx.lineWidth = 1
  for (let i = 0; i <= 5; i++) {
    const y = pad + (i / 5) * (H - pad * 2)
    ctx.beginPath()
    ctx.moveTo(pad, y)
    ctx.lineTo(W - pad, y)
    ctx.stroke()
    const val = Math.round(maxVal - (i / 5) * (maxVal - minVal))
    ctx.fillStyle = 'rgba(255,255,255,0.4)'
    ctx.font = '12px Arial'
    ctx.textAlign = 'right'
    ctx.fillText(val, pad - 6, y + 4)
  }

  const gradient = ctx.createLinearGradient(0, pad, 0, H - pad)
  gradient.addColorStop(0, 'rgba(167, 139, 250, 0.4)')
  gradient.addColorStop(1, 'rgba(167, 139, 250, 0)')

  ctx.beginPath()
  ctx.moveTo(toX(0), toY(data[0]))
  data.forEach((v, i) => { ctx.lineTo(toX(i), toY(v)) })
  ctx.lineTo(toX(data.length - 1), H - pad)
  ctx.lineTo(toX(0), H - pad)
  ctx.closePath()
  ctx.fillStyle = gradient
  ctx.fill()

  ctx.beginPath()
  ctx.moveTo(toX(0), toY(data[0]))
  data.forEach((v, i) => { ctx.lineTo(toX(i), toY(v)) })
  ctx.strokeStyle = '#a78bfa'
  ctx.lineWidth = 2.5
  ctx.lineJoin = 'round'
  ctx.stroke()

  data.forEach((v, i) => {
    ctx.beginPath()
    ctx.arc(toX(i), toY(v), 4, 0, Math.PI * 2)
    ctx.fillStyle = '#a78bfa'
    ctx.fill()
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 1.5
    ctx.stroke()
  })

  ctx.fillStyle = '#fff'
  ctx.font = 'bold 14px Arial'
  ctx.textAlign = 'center'
  ctx.fillText('Rating: ' + data[data.length - 1], toX(data.length - 1), toY(data[data.length - 1]) - 12)
}
