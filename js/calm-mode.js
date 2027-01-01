// 😌 POKOJNÝ REŽIM — bežné úlohy bez stresu: nevidno čas, rating sa nemení (ani pri chybe),
// žiadne combo ani zlaté úlohy. Mince za vyriešenie ostávajú. Rush, denná výzva a iné
// režimy fungujú normálne. Zapína sa v menu 🎮 Hry → ⚙️ Nastavenia. localStorage 'calmMode'.

import { state } from './state.js'

export const isCalm = () => localStorage.getItem('calmMode') === '1'
const special = () => state.puzzleRushMode || state.blunderMode || state.aiMode || state.bossMode ||
  state.mastersMode || state.dailyChallengeMode
// pokojný režim platí práve teraz (bežné úlohy alebo tréning)
export const calmNow = () => isCalm() && !special()

function apply() {
  document.body.classList.toggle('calm-mode', isCalm())
  const t = document.getElementById('calmToggle')
  if (t) t.textContent = isCalm() ? '😌 Pokojný režim: zapnutý' : '😌 Pokojný režim: vypnutý'
}

export function toggleCalm() {
  localStorage.setItem('calmMode', isCalm() ? '0' : '1')
  apply()
}

export function initCalm() { apply() }
