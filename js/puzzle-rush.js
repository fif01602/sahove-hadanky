import { state, saveAll } from './state.js'
import { game, board } from './game-instance.js'
import { removeHighlights, updateTurn, updateRating, applyFilter, loadRandomPuzzle } from './puzzle.js'
import { launchConfetti } from './confetti.js'
import { checkAchievements } from './achievements.js'
import { updateFavoriteButton } from './favorites.js'

let rushTimerInterval = null

export function startPuzzleRush() {
  if (state.dailyChallengeMode || state.trainingMode || state.blunderMode || state.aiMode || state.bossMode || state.mastersMode) return

  state.puzzleRushMode = true
  state.rushScore = 0
  state.rushLives = 3
  state.rushTimeLeft = 180

  document.getElementById('rushPanel').style.display = 'block'
  document.getElementById('rushBtn').style.display = 'none'
  document.getElementById('stats').style.display = 'none'
  document.getElementById('ratingGraph').style.display = 'none'
  document.getElementById('achievementsPanel').style.display = 'none'
  document.getElementById('historyPanel').style.display = 'none'

  updateRushDisplay()

  clearInterval(rushTimerInterval)
  rushTimerInterval = setInterval(() => {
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

  const index = Math.floor(Math.random() * state.allPuzzles.length)
  state.currentPuzzle = state.allPuzzles[index]
  state.currentMoveIndex = 0
  state.hintUsedThisPuzzle = false
  state.hintTaken = false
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

export function updateRushDisplay() {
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

export function exitPuzzleRush() {
  state.puzzleRushMode = false
  clearInterval(rushTimerInterval)
  document.getElementById('rushPanel').style.display = 'none'
  document.getElementById('rushBtn').style.display = 'inline-block'
  document.getElementById('stats').style.display = 'none'
  applyFilter()
  loadRandomPuzzle()
}
