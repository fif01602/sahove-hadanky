// Farebná téma šachovnice (klasika/zelená/modrá/drevo) — nezávislá od
// theme.js (svetlý/tmavý/nočný režim celej stránky). Mená sú zámerne
// odlišné od COLOR_THEMES/THEME_LABELS v theme.js a PUZZLE_THEMES
// v puzzle-filters.js, aby sa identifikátory naprieč modulmi nekrížili.
import { state } from './state.js'

const BOARD_THEMES = ['classic', 'green', 'blue', 'wood', 'pink', 'ocean', 'marble', 'night', 'lava', 'galaxy', 'xmas', 'tournament', 'mastery', 'valentin', 'karneval']
const BOARD_THEME_LABELS = {
  classic: '♟ Klasika',
  green:   '🟢 Zelená',
  blue:    '🔵 Modrá',
  wood:    '🟤 Drevo',
  pink:    '🌸 Ružová',
  ocean:   '🌊 Oceán',
  marble:  '🏛 Mramor',
  night:   '🌙 Nočná',
  lava:    '🌋 Láva',
  galaxy:  '🌌 Galaxia',
  xmas:    '🎄 Vianočná',
  tournament: '🏆 Turnajová',
  mastery: '🎓 Majstrovská',
  valentin: '💘 Valentínska',
  karneval: '🎭 Karnevalová'
}
// Skiny, ktoré treba kúpiť (id položky v obchode) — bez nej sa v cykle preskočia.
const LOCKED_THEMES = {
  pink: 'board_pink', ocean: 'board_ocean', marble: 'board_marble', night: 'board_night',
  lava: 'board_lava', galaxy: 'board_galaxy', xmas: 'board_xmas', tournament: 'board_tournament', mastery: 'board_mastery',
  valentin: 'board_valentin', karneval: 'board_karneval',
}

function isUnlocked(theme) {
  return !LOCKED_THEMES[theme] || state.ownedItems.includes(LOCKED_THEMES[theme])
}

export let currentBoardTheme = localStorage.getItem('boardTheme') || 'classic'

export function applyBoardTheme(theme) {
  if (!BOARD_THEMES.includes(theme) || !isUnlocked(theme)) theme = 'classic'
  const boardEl = document.getElementById('board')
  BOARD_THEMES.forEach(t => boardEl.classList.remove('board-theme-' + t))
  if (theme !== 'classic') boardEl.classList.add('board-theme-' + theme)
  document.getElementById('boardThemeToggle').textContent = BOARD_THEME_LABELS[theme]
  localStorage.setItem('boardTheme', theme)
  currentBoardTheme = theme
}

export function cycleBoardTheme() {
  const available = BOARD_THEMES.filter(isUnlocked)
  const next = available[(available.indexOf(currentBoardTheme) + 1) % available.length]
  applyBoardTheme(next)
}

export function initBoardTheme() {
  applyBoardTheme(currentBoardTheme)
}
