// 🧒 DETSKÝ REŽIM — pre úplne malých hráčov (zapína sa v ⚙️ Nastaveniach alebo pri novom profile).
//  • väčšie tlačidlá a písmo, menej bannerov a kariet na hlavnej stránke
//  • v menu 🎮 Hry len jednoduché režimy (denná výzva, Rush, počítač, súradnice, koncovky, noviny,
//    akadémia, maznáčik, album, koleso) — ostatné sa skryjú
//  • úlohy automaticky 🟢 Easy (pri vypnutí sa vráti pôvodná obťažnosť)
//  • jednoduchšie nápisy na tlačidlách
// Celé je to trieda body.kid-mode (css/kid-mode.css). Ukladá sa v profile: localStorage 'kidMode'.

import { state } from './state.js'

const $ = id => document.getElementById(id)
export const isKidMode = () => localStorage.getItem('kidMode') === '1'

function apply() {
  const on = isKidMode()
  document.body.classList.toggle('kid-mode', on)
  const t = $('kidToggle')
  if (t) t.textContent = on ? '🧒 Detský režim: zapnutý' : '🧒 Detský režim: vypnutý'
  const next = document.querySelector('[data-action="nextPuzzle"]')
  if (next) next.textContent = on ? '⏭ Ďalej' : '⏭ Ďalšia'
}

export async function toggleKidMode() {
  const on = !isKidMode()
  localStorage.setItem('kidMode', on ? '1' : '0')
  const { setDifficulty } = await import('./puzzle-filters.js')
  if (on) {
    localStorage.setItem('kidPrevDifficulty', state.currentDifficulty || 'all')
    setDifficulty('easy')
  } else {
    setDifficulty(localStorage.getItem('kidPrevDifficulty') || 'all')
  }
  apply()
}

export function initKidMode() {
  apply()
  // nový detský profil: prvé spustenie rovno na 🟢 Easy
  if (isKidMode() && !localStorage.getItem('kidPrevDifficulty')) {
    localStorage.setItem('kidPrevDifficulty', 'all')
    state.currentDifficulty = 'easy'
  }
}
