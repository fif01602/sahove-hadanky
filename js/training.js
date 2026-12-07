import { state, saveAll } from './state.js'
import { game, board } from './game-instance.js'
import { PUZZLE_THEMES } from './puzzle-filters.js'
import { removeHighlights, updateTurn, updateRating, startTimer, applyFilter, loadRandomPuzzle } from './puzzle.js'
import { updateFavoriteButton } from './favorites.js'

const TRACKED_THEMES = Object.keys(PUZZLE_THEMES).filter(t => t !== 'all')

// Volá sa po každom vyriešenom/nevyriešenom puzzle (vo všetkých režimoch),
// aby sa vedelo, v ktorých témach je hráč najslabší.
export function recordThemeAttempt(themeString, correct) {
  if (!themeString) return
  themeString.split(' ')
    .filter(t => TRACKED_THEMES.includes(t))
    .forEach(t => {
      if (!state.themeStats[t]) state.themeStats[t] = { attempts: 0, solved: 0 }
      state.themeStats[t].attempts++
      if (correct) state.themeStats[t].solved++
    })
}

function successRate(theme) {
  const s = state.themeStats[theme]
  if (!s || s.attempts === 0) return 0
  return s.solved / s.attempts
}

function weakestThemes(count) {
  return [...TRACKED_THEMES]
    .sort((a, b) => successRate(a) - successRate(b))
    .slice(0, count)
}

// Postupne rozširuje počet "najslabších" tém, kým sa nenájdu nejaké
// nevyriešené puzzle (napr. keď je pool pre 3 najslabšie témy vyprázdnený).
function buildTrainingPool() {
  for (let n = 3; n <= TRACKED_THEMES.length; n++) {
    const weak = weakestThemes(n)
    const pool = state.allPuzzles.filter(p =>
      p.theme && weak.some(t => p.theme.includes(t)) && !state.solvedPuzzleIds.includes(p.fen)
    )
    if (pool.length > 0) return { pool, weak: weakestThemes(3) }
  }
  return { pool: [], weak: weakestThemes(3) }
}

export function startTraining() {
  if (state.dailyChallengeMode || state.puzzleRushMode || state.blunderMode || state.aiMode || state.bossMode || state.mastersMode) return

  state.trainingMode = true
  state.trainingSolved = 0

  document.getElementById('trainingInfo').style.display = 'block'
  document.getElementById('dailyBtn').style.display = 'none'
  document.getElementById('rushBtn').style.display = 'none'
  document.getElementById('survivalBtn').style.display = 'none'
  document.getElementById('trainingBtn').style.display = 'none'

  document.getElementById('stats').style.display = 'none'
  document.getElementById('ratingGraph').style.display = 'none'
  document.getElementById('achievementsPanel').style.display = 'none'
  document.getElementById('historyPanel').style.display = 'none'
  document.getElementById('favoritesPanel').style.display = 'none'

  loadTrainingPuzzle()
}

export function loadTrainingPuzzle() {
  const { pool, weak } = buildTrainingPool()
  state.trainingThemes = weak

  if (pool.length === 0) {
    document.getElementById('status').innerHTML = '⚠️ Žiadne puzzle na trénovanie neostávajú!'
    updateTrainingInfo()
    return
  }

  const index = Math.floor(Math.random() * pool.length)
  state.currentPuzzle = pool[index]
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
  updateTrainingInfo()

  updateTurn()
  updateRating()
  updateFavoriteButton()
  startTimer()
}

function themeLabel(key) {
  const label = PUZZLE_THEMES[key] || key
  return label.replace(/^\S+\s/, '') // odstráni emoji prefix
}

export function updateTrainingInfo() {
  const el = document.getElementById('trainingLabel')
  if (!el) return
  const themes = state.trainingThemes.map(themeLabel).join(', ')
  el.innerHTML = '🎯 Trénuješ: ' + themes + ' · Vyriešených: ' + state.trainingSolved
}

export function exitTraining() {
  state.trainingMode = false
  document.getElementById('trainingInfo').style.display = 'none'
  document.getElementById('dailyBtn').style.display = 'inline-block'
  document.getElementById('rushBtn').style.display = 'inline-block'
  document.getElementById('survivalBtn').style.display = 'inline-block'
  document.getElementById('trainingBtn').style.display = 'inline-block'
  saveAll()
  applyFilter()
  loadRandomPuzzle()
}
