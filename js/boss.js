// PUZZLE TÝŽDŇA („boss“) — raz za týždeň jedno veľmi ťažké puzzle (rating 2300+),
// rovnaké pre všetkých hráčov v danom týždni. Hráč má 3 pokusy (každý zlý ťah
// = jeden pokus). Nápoveda ani riešenie sa nedajú. Za vyriešenie veľká odmena.

import { state, saveAll } from './state.js'
import { game, board } from './game-instance.js'
import { getWeekStartString, seededRandom } from './utils.js'
import { removeHighlights, updateTurn, updateRating, startTimer, stopTimer, applyFilter, loadRandomPuzzle } from './puzzle.js'
import { updateFavoriteButton } from './favorites.js'
import { addCoins, addDiamonds } from './coins.js'
import { recordStreakSolve } from './day-streak.js'
import { checkAchievements } from './achievements.js'
import { soundAchievement } from './audio.js'
import { launchConfetti } from './confetti.js'
import { addPassStars, trackEventTask } from './masters-event.js'

const MIN_RATING = 2300
const MAX_ATTEMPTS = 3
const REWARD_DIAMONDS = 10
const REWARD_COINS = 25

function currentWeek() {
  return getWeekStartString()
}

// Nový týždeň → nové puzzle a plné pokusy
function syncWeek() {
  if (state.bossWeek !== currentWeek()) {
    state.bossWeek = currentWeek()
    state.bossAttemptsLeft = MAX_ATTEMPTS
    saveAll()
  }
}

const solvedThisWeek = () => state.bossSolvedWeek === currentWeek()

function pickWeeklyPuzzle() {
  const hard = state.allPuzzles.filter(p => parseInt(p.rating) >= MIN_RATING)
  if (hard.length === 0) return null
  const rng = seededRandom(parseInt(currentWeek().replace(/-/g, '')) + 77)
  return hard[Math.floor(rng() * hard.length)]
}

function hearts() {
  return '❤️'.repeat(state.bossAttemptsLeft) + '🖤'.repeat(MAX_ATTEMPTS - state.bossAttemptsLeft)
}

export function updateBossButton() {
  syncWeek()
  const btn = document.getElementById('bossBtn')
  if (!btn) return
  if (solvedThisWeek()) {
    btn.textContent = '👑 Puzzle týždňa porazené ✅'
    btn.disabled = true
  } else if (state.bossAttemptsLeft <= 0) {
    btn.textContent = '👑 Puzzle týždňa · skús budúci týždeň'
    btn.disabled = true
  } else {
    btn.textContent = '👑 Puzzle týždňa ' + hearts()
    btn.disabled = false
  }
}

export function startBoss() {
  if (state.dailyChallengeMode || state.puzzleRushMode || state.trainingMode || state.blunderMode || state.aiMode || state.mastersMode) return
  syncWeek()
  if (solvedThisWeek() || state.bossAttemptsLeft <= 0) return
  const puzzle = pickWeeklyPuzzle()
  if (!puzzle) return

  state.bossMode = true
  state.currentPuzzle = puzzle
  state.currentMoveIndex = 0
  state.puzzleSolved = false
  state.hintUsedThisPuzzle = false
  state.hintTaken = false
  state.mistakeTaken = false
  state.solutionShown = false

  game.load(puzzle.fen)
  board.orientation(game.turn() === 'w' ? 'white' : 'black')
  board.position(game.fen(), true)
  removeHighlights()

  document.getElementById('bossInfo').style.display = 'block'
  ;['dailyBtn', 'rushBtn', 'survivalBtn', 'trainingBtn', 'blunderBtn', 'aiBtn', 'hintBtn'].forEach(id => {
    const el = document.getElementById(id)
    if (el) el.style.display = 'none'
  })
  ;['stats', 'ratingGraph', 'achievementsPanel', 'historyPanel', 'favoritesPanel'].forEach(id => {
    document.getElementById(id).style.display = 'none'
  })
  document.getElementById('refreshBtn').style.display = 'none'
  document.getElementById('solutionBtn').style.display = 'none'
  document.getElementById('status').innerHTML = '👑 Nájdi najlepší ťah! Každý zlý ťah stojí jeden pokus.'

  renderBossInfo()
  updateTurn()
  updateRating()
  updateFavoriteButton()
  startTimer()
}

function renderBossInfo() {
  document.getElementById('bossLabel').innerHTML =
    `👑 Puzzle týždňa · ⭐ ${state.currentPuzzle.rating} · Pokusy: ${hearts()}`
}

// Volá puzzle.js pri zlom ťahu v režime bossa (doska je už vrátená späť)
export function bossWrongMove() {
  state.bossAttemptsLeft = Math.max(0, state.bossAttemptsLeft - 1)
  saveAll()
  renderBossInfo()
  updateBossButton()
  if (state.bossAttemptsLeft > 0) {
    document.getElementById('status').innerHTML =
      `❌ Zlý ťah! Zostáva ${state.bossAttemptsLeft} ${state.bossAttemptsLeft === 1 ? 'pokus' : 'pokusy'} — klikni na 🔄 Refresh a skús znova.`
    document.getElementById('refreshBtn').style.display = 'inline-block'
  } else {
    stopTimer()
    document.getElementById('refreshBtn').style.display = 'none'
    document.getElementById('status').innerHTML = '💔 Došli pokusy. Nové puzzle týždňa príde v pondelok!'
  }
}

// Volá puzzle.js, keď je boss vyriešený
export function bossSolved() {
  state.bossSolvedWeek = currentWeek()
  state.bossSolvedTotal++
  addDiamonds(REWARD_DIAMONDS)
  addCoins(REWARD_COINS)
  recordStreakSolve()
  saveAll()
  soundAchievement()
  launchConfetti(4000)
  renderBossInfo()
  updateBossButton()
  document.getElementById('status').innerHTML =
    `👑 Porazil si puzzle týždňa! +${REWARD_DIAMONDS} 💎 +${REWARD_COINS} 🪙`
  document.getElementById('refreshBtn').style.display = 'none'
  checkAchievements()
  trackEventTask('boss_solved')
  addPassStars(3, 'Puzzle týždňa')
}

export function exitBoss() {
  if (!state.bossMode) return
  state.bossMode = false
  stopTimer()
  document.getElementById('bossInfo').style.display = 'none'
  ;['dailyBtn', 'rushBtn', 'survivalBtn', 'trainingBtn', 'blunderBtn', 'aiBtn'].forEach(id => {
    const el = document.getElementById(id)
    if (el) el.style.display = 'inline-block'
  })
  document.getElementById('hintBtn').style.display = ''
  document.getElementById('status').innerHTML = ''
  updateBossButton()
  applyFilter()
  loadRandomPuzzle()
}
