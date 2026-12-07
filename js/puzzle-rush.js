import { state, saveAll } from './state.js'
import { game, board } from './game-instance.js'
import { removeHighlights, updateTurn, updateRating, applyFilter, loadRandomPuzzle } from './puzzle.js'
import { launchConfetti } from './confetti.js'
import { checkAchievements } from './achievements.js'
import { updateFavoriteButton } from './favorites.js'

let rushTimerInterval = null

// REŽIM PREŽITIE — variant Rushu: bez časomiery, 3 životy a puzzle sú stále ťažšie
// (rating cieľa rastie s každým vyriešeným). Logiku ťahov rieši puzzle.js ako pri Rushi.
const SURVIVAL_START_RATING = 600
const SURVIVAL_STEP = 50
const isSurvival = () => state.rushVariant === 'survival'
const survivalTarget = () => SURVIVAL_START_RATING + state.rushScore * SURVIVAL_STEP

export function startSurvival() {
  startPuzzleRush('survival')
}

export function startPuzzleRush(variant = 'rush') {
  if (state.dailyChallengeMode || state.trainingMode || state.blunderMode || state.aiMode || state.bossMode || state.mastersMode) return

  state.puzzleRushMode = true
  state.rushVariant = variant === 'survival' ? 'survival' : 'rush'
  state.rushScore = 0
  state.rushLives = 3
  state.rushTimeLeft = 180

  document.getElementById('rushPanel').style.display = 'block'
  document.getElementById('rushBtn').style.display = 'none'
  document.getElementById('survivalBtn').style.display = 'none'
  document.getElementById('stats').style.display = 'none'
  document.getElementById('ratingGraph').style.display = 'none'
  document.getElementById('achievementsPanel').style.display = 'none'
  document.getElementById('historyPanel').style.display = 'none'

  updateRushDisplay()

  clearInterval(rushTimerInterval)
  if (!isSurvival()) rushTimerInterval = setInterval(() => {
    state.rushTimeLeft--
    updateRushDisplay()
    if (state.rushTimeLeft <= 0) {
      endPuzzleRush()
    }
  }, 1000)

  loadRushPuzzle()
}

export function loadRushPuzzle() {
  if (state.allPuzzles.length === 0) return

  if (isSurvival()) {
    state.currentPuzzle = pickSurvivalPuzzle()
  } else {
    const index = Math.floor(Math.random() * state.allPuzzles.length)
    state.currentPuzzle = state.allPuzzles[index]
  }
  state.currentMoveIndex = 0
  state.hintUsedThisPuzzle = false
  state.hintTaken = false
  state.mistakeTaken = false
  state.solutionShown = false
  state.puzzleSolved = false

  game.load(state.currentPuzzle.fen)
  board.orientation(game.turn() === 'w' ? 'white' : 'black')
  board.position(game.fen(), true)
  removeHighlights()

  document.getElementById('status').innerHTML = ''
  document.getElementById('refreshBtn').style.display = 'none'
  document.getElementById('solutionBtn').style.display = 'none'

  updateTurn()
  updateRating()
  updateFavoriteButton()
}

// Náhodné puzzle s ratingom blízko cieľa; keď také nie je, rozsah sa postupne rozširuje
function pickSurvivalPuzzle() {
  const target = survivalTarget()
  for (let range = 75; range <= 3000; range *= 2) {
    const pool = state.allPuzzles.filter(p => Math.abs((parseInt(p.rating) || 0) - target) <= range)
    if (pool.length) return pool[Math.floor(Math.random() * pool.length)]
  }
  return state.allPuzzles[Math.floor(Math.random() * state.allPuzzles.length)]
}

export function updateRushDisplay() {
  const info = document.getElementById('rushInfo')
  if (isSurvival()) {
    const hearts = '❤️'.repeat(state.rushLives) + '🖤'.repeat(3 - state.rushLives)
    info.innerHTML = '🛡 Prežitie: ' + state.rushScore + ' puzzle | ' + hearts + ' | 📈 obťažnosť ~' + survivalTarget()
    info.style.color = state.rushLives === 1 ? '#f87171' : ''
    return
  }
  const minutes = Math.floor(state.rushTimeLeft / 60)
  const seconds = state.rushTimeLeft % 60
  const timeStr = minutes + ':' + (seconds < 10 ? '0' : '') + seconds
  const hearts = '❤️'.repeat(state.rushLives) + '🖤'.repeat(3 - state.rushLives)

  document.getElementById('rushInfo').innerHTML =
    '⚡ Rush: ' + state.rushScore + ' puzzle | ' + hearts + ' | ⏱ ' + timeStr

  if (state.rushTimeLeft <= 30) {
    document.getElementById('rushInfo').style.color = '#f87171'
  } else {
    document.getElementById('rushInfo').style.color = ''
  }
}

export function endPuzzleRush() {
  clearInterval(rushTimerInterval)
  state.puzzleRushMode = false
  if (isSurvival()) { endSurvival(); return }

  if (state.rushScore > state.rushBestScore) {
    state.rushBestScore = state.rushScore
  }

  if (state.rushLives === 3) {
    state.flawlessRushCount++
  }

  saveAll()
  checkAchievements()
  launchConfetti(3000)

  document.getElementById('rushPanel').style.display = 'none'
  document.getElementById('rushBtn').style.display = 'inline-block'
  document.getElementById('survivalBtn').style.display = 'inline-block'

  const statsEl = document.getElementById('stats')
  statsEl.style.display = 'block'
  statsEl.innerHTML = `
    <h2>⚡ Puzzle Rush dokončený!</h2>
    <div class="stats-grid">
      <div class="stat-item">
        <span class="stat-label">✅ Vyriešené</span>
        <span class="stat-value">${state.rushScore}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">🏆 Rekord</span>
        <span class="stat-value">${state.rushBestScore}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">❤️ Zostatok životov</span>
        <span class="stat-value">${state.rushLives} / 3</span>
      </div>
    </div>
    <button data-action="startPuzzleRush" style="margin-top:16px; margin-right:8px;">
      ⚡ Hrať znova
    </button>
    <button data-action="exitPuzzleRush" style="margin-top:16px;">
      🎮 Späť na normálnu hru
    </button>
  `
}

function endSurvival() {
  const record = state.rushScore > state.survivalBestScore
  if (record) state.survivalBestScore = state.rushScore
  saveAll()
  checkAchievements()
  launchConfetti(record ? 3500 : 1500)

  document.getElementById('rushPanel').style.display = 'none'
  document.getElementById('rushBtn').style.display = 'inline-block'
  document.getElementById('survivalBtn').style.display = 'inline-block'

  const statsEl = document.getElementById('stats')
  statsEl.style.display = 'block'
  statsEl.innerHTML = `
    <h2>🛡 Prežitie skončilo!</h2>
    ${record ? '<p class="survival-record">🎉 Nový rekord!</p>' : ''}
    <div class="stats-grid">
      <div class="stat-item">
        <span class="stat-label">✅ Vyriešené</span>
        <span class="stat-value">${state.rushScore}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">🏆 Rekord</span>
        <span class="stat-value">${state.survivalBestScore}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">📈 Dosiahnutá obťažnosť</span>
        <span class="stat-value">~${survivalTarget()}</span>
      </div>
    </div>
    <button data-action="startSurvival" style="margin-top:16px; margin-right:8px;">
      🛡 Hrať znova
    </button>
    <button data-action="exitPuzzleRush" style="margin-top:16px;">
      🎮 Späť na normálnu hru
    </button>
  `
}

export function exitPuzzleRush() {
  state.puzzleRushMode = false
  clearInterval(rushTimerInterval)
  document.getElementById('rushPanel').style.display = 'none'
  document.getElementById('rushBtn').style.display = 'inline-block'
  document.getElementById('survivalBtn').style.display = 'inline-block'
  document.getElementById('stats').style.display = 'none'
  applyFilter()
  loadRandomPuzzle()
}
