// Farebná téma šachovnice (klasika/zelená/modrá/drevo) — nezávislá od
// theme.js (svetlý/tmavý/nočný režim celej stránky). Mená sú zámerne
// odlišné od COLOR_THEMES/THEME_LABELS v theme.js a PUZZLE_THEMES
// v puzzle-filters.js, aby sa identifikátory naprieč modulmi nekrížili.
const BOARD_THEMES = ['classic', 'green', 'blue', 'wood']
const BOARD_THEME_LABELS = {
  classic: '♟ Klasika',
  green:   '🟢 Zelená',
  blue:    '🔵 Modrá',
  wood:    '🟤 Drevo'
}

export let currentBoardTheme = localStorage.getItem('boardTheme') || 'classic'

export function applyBoardTheme(theme) {
  const boardEl = document.getElementById('board')
  BOARD_THEMES.forEach(t => boardEl.classList.remove('board-theme-' + t))
  if (theme !== 'classic') boardEl.classList.add('board-theme-' + theme)
  document.getElementById('boardThemeToggle').textContent = BOARD_THEME_LABELS[theme]
  localStorage.setItem('boardTheme', theme)
  currentBoardTheme = theme
}

export function cycleBoardTheme() {
  const next = BOARD_THEMES[(BOARD_THEMES.indexOf(currentBoardTheme) + 1) % BOARD_THEMES.length]
  applyBoardTheme(next)
}

export function initBoardTheme() {
  applyBoardTheme(currentBoardTheme)
}
