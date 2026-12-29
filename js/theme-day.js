// 🧭 TÉMA DŇA — každý deň iná taktická téma (rovnaká pre všetkých hráčov).
// Úlohy s touto témou dávajú 2× mince (v každom režime, kde sú mince za úlohy).
// Karta na hlavnej stránke: kliknutím sa zapne filter na tému dňa.
// coins.js sa pýta themeDayMult(), play-bonus.js ukáže odznak pri zhodnej úlohe.

import { state } from './state.js'

export const THEME_DAY_MULT = 2
// mat v 1/2/3 sa berie ako jedna téma „mat“
const THEMES = [
  { key: 'mate', filter: 'mateIn2', icon: '💀', name: 'Maty', match: t => /mateIn\d/.test(t) },
  { key: 'fork', icon: '🍴', name: 'Vidlička' },
  { key: 'pin', icon: '📌', name: 'Väzba' },
  { key: 'skewer', icon: '🗡', name: 'Napichnutie' },
  { key: 'discoveredAttack', icon: '👁', name: 'Odhalený útok' },
  { key: 'hangingPiece', icon: '🎯', name: 'Visacia figúra' },
  { key: 'sacrifice', icon: '💎', name: 'Obeť' },
  { key: 'deflection', icon: '↩', name: 'Odvedenie' },
  { key: 'doubleCheck', icon: '⚡', name: 'Dvojitý šach' },
]

const $ = id => document.getElementById(id)

// Téma podľa dátumu (rovnaká pre všetkých); dva dni po sebe nikdy rovnaká.
const seedOf = d => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()
function hash(n) {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return (h ^ (h >>> 16)) >>> 0
}
const raw = d => hash(seedOf(d)) % THEMES.length
// včerajšia téma sa počíta rovnako (reťaz 30 dní dozadu), aby sa nikdy nezopakovala
function indexOf(d, depth = 30) {
  const i = raw(d)
  if (!depth) return i
  return i === indexOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1), depth - 1) ? (i + 1) % THEMES.length : i
}
let cache = { day: '', T: null }
export function themeOfDay(day = new Date()) {
  const d = new Date(day.getFullYear(), day.getMonth(), day.getDate())
  const key = seedOf(d)
  if (cache.day !== key) cache = { day: key, T: THEMES[indexOf(d)] }
  return cache.T
}

export function isThemeDayPuzzle(p = state.currentPuzzle) {
  if (!p || !p.theme) return false
  const T = themeOfDay()
  return T.match ? T.match(p.theme) : p.theme.split(' ').includes(T.key)
}

export const themeDayMult = () => isThemeDayPuzzle() ? THEME_DAY_MULT : 1

function render() {
  const c = $('themeDayCard')
  if (!c) return
  const T = themeOfDay()
  const on = state.currentThemeFilter === (T.filter || T.key)
  const html = `<span>🧭</span> Téma dňa: <b>${T.icon} ${T.name}</b> · ${THEME_DAY_MULT}× mince ${on ? '<i>✓ hráš ju</i>' : '<i>Hrať →</i>'}`
  if (c.innerHTML !== html) c.innerHTML = html
  c.hidden = false
}

// klik na kartu: filter na tému dňa (setThemeFilter si sám skontroluje režim)
export async function playThemeDay() {
  const T = themeOfDay()
  const { setThemeFilter } = await import('./puzzle-filters.js')
  setThemeFilter(T.filter || T.key)
  render()
}

export function initThemeDay() {
  render()
  setInterval(render, 60000) // nový deň
}
