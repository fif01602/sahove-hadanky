import { state, resetAll } from './state.js'
import { getTodayString } from './utils.js'
import { board } from './game-instance.js'
import { setupBoard, resetPuzzle, resetStats, showHint, showSolution, nextPuzzle, flipBoard, applyFilter, loadRandomPuzzle, updateScore, updateStreak, updateTurn, updatePuzzleNumber } from './puzzle.js'
import { setDifficulty, setThemeFilter, initDifficultyButtons, initThemeButtons } from './puzzle-filters.js'
import { cycleTheme, initTheme } from './theme.js'
import { cycleBoardTheme, initBoardTheme } from './board-theme.js'
import { toggleGraph } from './rating.js'
import { toggleAchievements, checkAchievements } from './achievements.js'
import { toggleQuests, initQuests } from './quests.js'
import { toggleHistory, replayPuzzle } from './history.js'
import { toggleFavorite, toggleFavoritesPanel, playFavorite, removeFavorite } from './favorites.js'
import { startDailyChallenge, exitDailyChallenge } from './daily-challenge.js'
import { startPuzzleRush, exitPuzzleRush } from './puzzle-rush.js'
import { startTraining, exitTraining } from './training.js'
import { startBlunderMode, exitBlunderMode, guessGood, guessBlunder } from './blunder-detective.js'
import { startAiMode, exitAiMode, newAiGame, setAiColor, setAiDifficulty } from './vs-computer.js'
import { updateBonusPoints, updateBestStreak, updateTotalSolved, updateProgressBar } from './stats-ui.js'
import { displayPlayerRating } from './rating.js'
import { updateDailyStreakDisplay } from './daily-challenge.js'

function toggleMenu() {
  const el = document.getElementById('menuPanel')
  const backdrop = document.getElementById('menuBackdrop')
  const open = el.style.display === 'none' || el.style.display === ''
  el.style.display = open ? 'block' : 'none'
  backdrop.style.display = open ? 'block' : 'none'
}

// AKCIE OVLÁDANÉ TLAČIDLAMI (data-action / data-arg v HTML)
// Namiesto onclick="..." atribútov v HTML je tu jeden delegovaný listener,
// ktorý funguje rovnako pre statické aj dynamicky generované tlačidlá
// (napr. tlačidlá vo výsledkovej obrazovke).
const actions = {
  toggleMenu,
  cycleTheme,
  cycleBoardTheme,
  startDailyChallenge,
  exitDailyChallenge,
  startPuzzleRush,
  exitPuzzleRush,
  startTraining,
  exitTraining,
  startBlunderMode,
  exitBlunderMode,
  guessGood,
  guessBlunder,
  startAiMode,
  exitAiMode,
  newAiGame,
  resetStats,
  resetPuzzle,
  showSolution,
  showHint,
  flipBoard,
  toggleGraph,
  toggleAchievements,
  toggleQuests,
  toggleHistory,
  toggleFavorite,
  toggleFavoritesPanel,
  nextPuzzle,
  resetAll,
  setDifficulty: el => setDifficulty(el.dataset.diff),
  setThemeFilter: el => setThemeFilter(el.dataset.theme),
  aiSetColor: el => setAiColor(el.dataset.color),
  aiSetDifficulty: el => setAiDifficulty(parseInt(el.dataset.depth, 10)),
  replayPuzzle: el => replayPuzzle(parseInt(el.dataset.arg, 10)),
  playFavorite: el => playFavorite(parseInt(el.dataset.arg, 10)),
  removeFavorite: el => removeFavorite(parseInt(el.dataset.arg, 10)),
}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]')
  if (!el) return
  const handler = actions[el.dataset.action]
  if (handler) handler(el)

  // Klik na položku VNÚTRI menu (nie na samotné tlačidlo Menu) menu zatvorí,
  // aby neprekážalo nad panelom, ktorý práve otvorilo.
  if (el.dataset.action !== 'toggleMenu' && el.closest('#menuPanel')) {
    document.getElementById('menuPanel').style.display = 'none'
    document.getElementById('menuBackdrop').style.display = 'none'
  }
})

// KLÁVESOVÉ SKRATKY: medzerník = ďalšia úloha, H = nápoveda.
// Ak má fokus tlačidlo/input, necháme prehliadač spracovať kláves normálne
// (napr. medzerník by inak klikol na fokusnuté tlačidlo AJ spustil skratku).
document.addEventListener('keydown', e => {
  if (e.target.closest('button, input, textarea, select')) return

  if (e.code === 'Space') {
    e.preventDefault()
    nextPuzzle()
  } else if (e.key.toLowerCase() === 'h') {
    showHint()
  }
})

// TÉMA (svetlá/tmavá/nočná) sa nastavuje hneď, nezávisle od načítania puzzlov
initTheme()
initBoardTheme()

function resizeBoard() {
  const wrapper = document.getElementById('board-wrapper')
  const size = Math.min(wrapper.offsetWidth, 500)
  document.getElementById('board').style.width = size + 'px'
  if (board) board.resize()
}

window.addEventListener('resize', resizeBoard)
window.addEventListener('load', () => setTimeout(resizeBoard, 300))

setupBoard()

fetch('puzzles.json')
  .then(response => response.json())
  .then(data => {
    state.allPuzzles = data

    const today = getTodayString()
    if (state.dailyCompleted && state.lastDailyDate === today) {
      document.getElementById('dailyBtn').textContent = '✅ Výzva splnená!'
      document.getElementById('dailyBtn').disabled = true
    }

    initDifficultyButtons()
    initThemeButtons()
    applyFilter()
    loadRandomPuzzle()
    updateScore()
    updateStreak()
    updateTurn()
    updatePuzzleNumber()
    updateBonusPoints()
    updateBestStreak()
    updateTotalSolved()
    updateProgressBar()
    displayPlayerRating()
    updateDailyStreakDisplay()
    checkAchievements()
    initQuests()
  })
