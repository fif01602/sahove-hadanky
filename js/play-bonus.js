// ✨ ZLATÁ ÚLOHA + 🔥 COMBO — len v bežnom riešení úloh (nie Rush, denná, tréning…).
//  • Zlatá úloha: pri novej úlohe 4 % šanca (najviac 3 za deň). Šachovnica sa
//    rozžiari a za vyriešenie bez chyby a nápovedy je 10× mincí + 💎 2.
//  • Combo: úlohy za sebou bez chyby a nápovedy — od 10. ×2 mince, od 20. ×3.
//    Chyba, nápoveda, riešenie alebo preskočenie úlohy combo zrušia.
// puzzle.js volá rollGolden() pri novej úlohe, comboBreak() pri chybe a playBonus() po vyriešení.

import { state, saveAll } from './state.js'
import { getTodayString } from './utils.js'
import { addCoins, addDiamonds } from './coins.js'
import { soundAchievement } from './audio.js'
import { launchConfetti } from './confetti.js'
import { isThemeDayPuzzle, themeOfDay, THEME_DAY_MULT } from './theme-day.js'

const GOLD_CHANCE = 0.04
const GOLD_PER_DAY = 3
const GOLD_MULT = 10
const GOLD_DIAMONDS = 2
const COMBO_STEPS = [[20, 3], [10, 2]] // [od koľkých, násobič]
// 🛡️ Štít comba: pri chybe (od comba 3) sa sám použije a combo ostane. Kupuje sa v obchode.
export const SHIELD_MAX = 3
export const SHIELD_PRICE = 40 // 🪙
const SHIELD_FROM = 3
export const shields = () => parseInt(localStorage.getItem('comboShields') || '0', 10)
export function addShield() {
  if (shields() >= SHIELD_MAX) return false
  localStorage.setItem('comboShields', String(shields() + 1))
  return true
}
let shieldedFen = null // úloha, v ktorej štít už zachránil combo

let goldenFen = null
let combo = parseInt(sessionStorage.getItem('combo') || '0', 10)
let best = parseInt(localStorage.getItem('comboBest') || '0', 10)
let brokenN = 0, brokenUntil = 0 // 💥 práve prerušené combo
let bumpUntil = 0 // krátka animácia čísla po náraste

const $ = id => document.getElementById(id)
const normalMode = () => localStorage.getItem('calmMode') !== '1' && !(state.puzzleRushMode || state.blunderMode || state.aiMode || state.bossMode ||
  state.mastersMode || state.dailyChallengeMode || state.trainingMode)
export const isGolden = () => !!goldenFen && normalMode() && state.currentPuzzle && state.currentPuzzle.fen === goldenFen
export const currentCombo = () => combo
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
  if (n > combo) bumpUntil = Date.now() + 700
  combo = n
  sessionStorage.setItem('combo', String(n))
  render()
}

export function comboBreak(reason = '') {
  if (!normalMode()) return
  // 🛡️ chyba pri combe 3+ a mám štít → combo ostane (raz za úlohu)
  if (reason === 'mistake' && combo >= SHIELD_FROM && state.currentPuzzle) {
    if (shieldedFen === state.currentPuzzle.fen) return
    if (shields() > 0) {
      localStorage.setItem('comboShields', String(shields() - 1))
      shieldedFen = state.currentPuzzle.fen
      flash(`🛡️ Štít ochránil combo ${combo}! (ostáva ${shields()})`)
      soundAchievement()
      return
    }
  }
  if (combo >= 3) { brokenN = combo; brokenUntil = Date.now() + 2500 }
  if (combo) setCombo(0)
  if (goldenFen && isGolden()) { goldenFen = null; flash('✨ Zlatá úloha stratila lesk… (chyba)') }
  render()
}

// Po vyriešení v bežnom režime. coins = koľko mincí dala úloha. Vráti { extra, text }.
export function playBonus(clean, coins) {
  if (!normalMode()) return { extra: 0, text: '' }
  const gold = isGolden() && clean
  goldenFen = null
  if (!clean && shieldedFen === state.currentPuzzle.fen && !state.hintTaken && !state.solutionShown) {
    shieldedFen = null // 🛡️ štít podržal combo — ďalej bez navýšenia
    render()
    return { extra: 0, text: ' 🛡️ combo zachránené' }
  }
  shieldedFen = null
  if (!clean) { comboBreak(); return { extra: 0, text: '' } }
  setCombo(combo + 1)
  if (combo > best) { best = combo; localStorage.setItem('comboBest', String(best)) }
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
  if (combo === 10 || combo === 20) flash(`🔥 Combo ${combo}! Teraz ×${comboMult(combo)} mince`)
  saveAll()
  render()
  return { extra, text: parts.length ? ' ' + parts.join(' ') : '' }
}

let flashText = '', flashUntil = 0
function flash(t) { flashText = t; flashUntil = Date.now() + 3500; render() }

// 🔥 počítadlo: plamienok, veľké číslo, pásik k ďalšiemu násobiču a odznak ×2 / ×3
function comboHtml() {
  const m = comboMult(combo)
  const next = COMBO_STEPS.slice().reverse().find(([from]) => combo < from)
  const from = next ? (COMBO_STEPS.find(([f]) => f <= combo) || [0])[0] : 0
  const pct = next ? (combo - from) / (next[0] - from) * 100 : 100
  const left = next ? next[0] - combo : 0
  const lvl = m >= 3 ? 3 : m >= 2 ? 2 : 1
  const bump = Date.now() < bumpUntil ? 'bump' : ''
  return `<div class="pb-cb lvl-${lvl} ${bump}">
      <span class="cb-fire">🔥</span>
      <span class="cb-n"><b>${combo}</b><small>combo</small></span>
      <span class="cb-bar"><i style="width:${pct}%"></i><em>${next ? `×${next[1]} o ${left} ${left === 1 ? 'úlohu' : left < 5 ? 'úlohy' : 'úloh'}` : 'MAX'}</em></span>
      <span class="cb-mult">×${m}</span>
      ${best > 1 ? `<span class="cb-best" title="Tvoj rekord">🏆 ${best}</span>` : ''}
      ${shields() ? `<span class="cb-shield" title="Štíty comba">🛡️ ${shields()}</span>` : ''}
    </div>`
}

function render() {
  const el = $('playBonus'), wrap = $('board-wrapper')
  if (!el || !wrap) return
  const on = normalMode(), now = Date.now()
  const gold = isGolden() && !state.puzzleSolved
  wrap.classList.toggle('golden', gold)
  const parts = []
  if (gold) parts.push('<span class="pb-pill pb-gold">✨ Zlatá úloha! Bez chyby = 10× mince + 💎 2</span>')
  if (state.currentPuzzle && !state.aiMode && !state.mastersMode && !state.blunderMode && isThemeDayPuzzle()) {
    const T = themeOfDay()
    parts.push(`<span class="pb-pill pb-theme">🧭 Téma dňa ${T.icon} ${T.name} · ${THEME_DAY_MULT}× mince</span>`)
  }
  if (on && combo >= 1) parts.push(comboHtml())
  else if (on && now < brokenUntil) parts.push(`<div class="pb-cb broken"><span class="cb-fire">💥</span><span class="cb-n"><b>${brokenN}</b><small>combo</small></span><span class="cb-msg">Combo prerušené… skús znova!</span></div>`)
  if (now < flashUntil) parts.push(`<span class="pb-pill pb-flash">${flashText}</span>`)
  const html = parts.join('')
  el.hidden = !parts.length
  if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html }
}

export function initPlayBonus() {
  render()
  setInterval(render, 1000)
}
