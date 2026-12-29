// ✨ ZLATÁ ÚLOHA + 🔥 COMBO — len v bežnom riešení úloh (nie Rush, denná, tréning…).
//  • Zlatá úloha: pri novej úlohe 4 % šanca (najviac 3 za deň). Šachovnica sa
//    rozžiari a za vyriešenie bez chyby a nápovedy je 10× mincí + 💎 2.
//  • Combo: úlohy za sebou bez chyby a nápovedy — od 5. ×2 mince, od 10. ×3.
//    Chyba, nápoveda, riešenie alebo preskočenie úlohy combo zrušia.
// puzzle.js volá rollGolden() pri novej úlohe, comboBreak() pri chybe a playBonus() po vyriešení.

import { state, saveAll } from './state.js'
import { getTodayString } from './utils.js'
import { addCoins, addDiamonds } from './coins.js'
import { soundAchievement } from './audio.js'
import { launchConfetti } from './confetti.js'

const GOLD_CHANCE = 0.04
const GOLD_PER_DAY = 3
const GOLD_MULT = 10
const GOLD_DIAMONDS = 2
const COMBO_STEPS = [[10, 3], [5, 2]] // [od koľkých, násobič]

let goldenFen = null
let combo = parseInt(sessionStorage.getItem('combo') || '0', 10)

const $ = id => document.getElementById(id)
const normalMode = () => !(state.puzzleRushMode || state.blunderMode || state.aiMode || state.bossMode ||
  state.mastersMode || state.dailyChallengeMode || state.trainingMode)
export const isGolden = () => !!goldenFen && normalMode() && state.currentPuzzle && state.currentPuzzle.fen === goldenFen
export const comboMult = n => (COMBO_STEPS.find(([from]) => n >= from) || [0, 1])[1]

function goldDay() {
  const d = JSON.parse(localStorage.getItem('goldDay') || '{}')
  return d.day === getTodayString() ? d : { day: getTodayString(), n: 0 }
}

export function rollGolden() {
  goldenFen = null
  if (normalMode() && goldDay().n < GOLD_PER_DAY && !state.solvedPuzzleIds.includes(state.currentPuzzle.fen) && Math.random() < GOLD_CHANCE) {
    goldenFen = state.currentPuzzle.fen
    const d = goldDay(); d.n++
    localStorage.setItem('goldDay', JSON.stringify(d))
    soundAchievement()
  }
  render()
}

function setCombo(n) {
  combo = n
  sessionStorage.setItem('combo', String(n))
  render()
}

export function comboBreak() {
  if (!normalMode()) return
  if (combo) setCombo(0)
  if (goldenFen && isGolden()) { goldenFen = null; flash('✨ Zlatá úloha stratila lesk… (chyba)') }
  render()
}

// Po vyriešení v bežnom režime. coins = koľko mincí dala úloha. Vráti { extra, text }.
export function playBonus(clean, coins) {
  if (!normalMode()) return { extra: 0, text: '' }
  const gold = isGolden() && clean
  goldenFen = null
  if (!clean) { setCombo(0); return { extra: 0, text: '' } }
  setCombo(combo + 1)
  const m = comboMult(combo) * (gold ? GOLD_MULT : 1)
  const extra = coins > 0 ? coins * (m - 1) : 0
  if (extra) addCoins(extra)
  const parts = []
  if (gold) {
    addDiamonds(GOLD_DIAMONDS, true)
    parts.push(`✨ Zlatá úloha! +${extra + coins} 🪙 +${GOLD_DIAMONDS} 💎`)
    launchConfetti(2500)
    soundAchievement()
  } else if (comboMult(combo) > 1) parts.push(`🔥 Combo ×${comboMult(combo)}: +${extra} 🪙`)
  if (combo === 5 || combo === 10) flash(`🔥 Combo ${combo}! Teraz ×${comboMult(combo)} mince`)
  saveAll()
  render()
  return { extra, text: parts.length ? ' ' + parts.join(' ') : '' }
}

let flashText = '', flashUntil = 0
function flash(t) { flashText = t; flashUntil = Date.now() + 3500; render() }

function render() {
  const el = $('playBonus'), wrap = $('board-wrapper')
  if (!el || !wrap) return
  const on = normalMode()
  const gold = isGolden() && !state.puzzleSolved
  wrap.classList.toggle('golden', gold)
  const parts = []
  if (gold) parts.push('<span class="pb-gold">✨ Zlatá úloha! Bez chyby = 10× mince + 💎 2</span>')
  if (on && combo >= 2) {
    const next = COMBO_STEPS.slice().reverse().find(([from]) => combo < from)
    parts.push(`<span class="pb-combo ${comboMult(combo) > 1 ? 'hot' : ''}">🔥 Combo ${combo}${comboMult(combo) > 1 ? ` · ×${comboMult(combo)}` : ''}${next ? ` <small>(×${next[1]} od ${next[0]})</small>` : ''}</span>`)
  }
  if (Date.now() < flashUntil) parts.push(`<span class="pb-flash">${flashText}</span>`)
  const html = parts.join('')
  el.hidden = !parts.length
  if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html }
}

export function initPlayBonus() {
  render()
  setInterval(render, 1000)
}
