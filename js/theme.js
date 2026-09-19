// Prepínanie farebnej témy (svetlá / tmavá / nočná) tlačidlom vpravo hore.
// Pozor: nazýva sa COLOR_THEMES, nie THEMES — "THEMES" je už obsadené
// v puzzle-filters.js pre kategórie puzzle (mat, vidlička, väzba...).
// Kolízia týchto dvoch identifikátorov bola pôvodne príčinou toho,
// že tlačidlo prepínania témy prestalo fungovať.
const COLOR_THEMES = ['dark', 'light', 'night']
const THEME_LABELS = {
  dark: '☀️ Light',
  light: '🌙 Noc',
  night: '🔆 Dark'
}

export let currentTheme = localStorage.getItem('theme') || 'dark'

export function applyTheme(theme) {
  document.body.classList.remove('light', 'night')
  if (theme === 'light') document.body.classList.add('light')
  if (theme === 'night') document.body.classList.add('night')
  document.getElementById('themeToggle').textContent = THEME_LABELS[theme]
  localStorage.setItem('theme', theme)
  currentTheme = theme
}

export function cycleTheme() {
  const next = COLOR_THEMES[(COLOR_THEMES.indexOf(currentTheme) + 1) % COLOR_THEMES.length]
  applyTheme(next)
}

export function initTheme() {
  applyTheme(currentTheme)
}
