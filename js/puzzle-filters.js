import { state, saveAll } from './state.js'
import { applyFilter, loadRandomPuzzle } from './puzzle.js'

export const DIFFICULTIES = {
  all:    { min: 0,    max: 9999, label: '🌐 Všetky' },
  easy:   { min: 0,    max: 800,  label: '🟢 Easy' },
  medium: { min: 800,  max: 1500, label: '🟡 Medium' },
  hard:   { min: 1500, max: 2200, label: '🔴 Hard' },
  expert: { min: 2200, max: 9999, label: '⚫ Expert' },
}

// PUZZLE_THEMES = kategórie taktík (mat, vidlička, väzba...). Volá sa inak
// ako COLOR_THEMES v theme.js, aby sa identifikátory nekrížili.
export const PUZZLE_THEMES = {
  all:               '🌐 Všetky',
  mateIn1:           '💀 Mat v 1',
  mateIn2:           '💀 Mat v 2',
  mateIn3:           '💀 Mat v 3',
  fork:              '🍴 Vidlička',
  pin:               '📌 Väzba',
  skewer:            '🗡 Napichnutie',
  discoveredAttack:  '👁 Odhalený útok',
  hangingPiece:      '🎯 Visacia figúra',
  sacrifice:         '💎 Obeť',
  deflection:        '↩ Odvedenie',
  doubleCheck:       '⚡ Dvojitý šach',
  xRayAttack:        '🔮 RTG útok',
}

export function setDifficulty(key) {
  if (state.dailyChallengeMode || state.puzzleRushMode || state.trainingMode || state.blunderMode || state.aiMode || state.bossMode || state.mastersMode) return

  state.currentDifficulty = key
  saveAll()
  applyFilter()

  document.querySelectorAll('.diff-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.diff === key)
  })

  if (state.remainingPuzzles.length === 0) {
    document.getElementById('status').innerHTML = '⚠️ Žiadne puzzle pre túto obtiažnosť!'
  } else {
    loadRandomPuzzle()
  }
}

export function initDifficultyButtons() {
  document.querySelectorAll('.diff-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.diff === state.currentDifficulty)
  })
}

export function setThemeFilter(key) {
  if (state.dailyChallengeMode || state.puzzleRushMode || state.trainingMode || state.blunderMode || state.aiMode || state.bossMode || state.mastersMode) return

  state.currentThemeFilter = key
  saveAll()
  applyFilter()

  document.querySelectorAll('.theme-filter-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.theme === key)
  })

  if (state.remainingPuzzles.length === 0) {
    document.getElementById('status').innerHTML = '⚠️ Žiadne puzzle pre túto tému!'
  } else {
    loadRandomPuzzle()
  }
}

export function initThemeButtons() {
  document.querySelectorAll('.theme-filter-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.theme === state.currentThemeFilter)
  })
}
