// DENNÁ ODMENA ZA PRIHLÁSENIE — 7-dňový kolotoč odmien (od 24. 12. 2026,
// keď skončí adventný kalendár). Raz za deň sa dá vyzdvihnúť ďalšia odmena;
// po 7. dni sa začína znova od 1. Vynechaný deň kolotoč neresetuje.
//
// Test pred spustením (len lokálne): localhost:53219/index.html?rewards=1

import { state, saveAll } from './state.js'
import { getTodayString } from './utils.js'
import { addCoins, addDiamonds } from './coins.js'
import { soundAchievement } from './audio.js'
import { showAchievementPopup } from './popup.js'
import { MAX_FREEZERS, refreshStreakUi } from './day-streak.js'

const START_DATE = '2026-12-24'
const FREEZER_FALLBACK_COINS = 50

const REWARDS = [
  { coins: 10 },
  { coins: 15 },
  { diamonds: 1 },
  { coins: 20 },
  { diamonds: 2 },
  { coins: 30 },
  { diamonds: 5, freezer: 1 }, // 7. deň — veľká odmena
]

function isPreview() {
  const local = location.hostname === 'localhost' || location.hostname === '127.0.0.1'
  return local && new URLSearchParams(location.search).get('rewards') === '1'
}

function isAvailable() {
  const today = getTodayString()
  return (today >= START_DATE || isPreview()) && state.loginLastClaim !== today
}

function rewardText(r) {
  const parts = []
  if (r.coins) parts.push('+' + r.coins + ' 🪙')
  if (r.diamonds) parts.push('+' + r.diamonds + ' 💎')
  if (r.freezer) parts.push('+' + r.freezer + ' ❄️')
  return parts.join(' ')
}

export function initLoginRewards() {
  render()
}

function render() {
  const el = document.getElementById('loginReward')
  if (!isAvailable()) {
    el.hidden = true
    return
  }
  const day = state.loginDay % REWARDS.length
  el.hidden = false
  el.innerHTML = `
    <span class="lr-title">🎁 Denná odmena</span>
    <span class="lr-days">${REWARDS.map((r, i) =>
      `<span class="lr-dot ${i < day ? 'done' : i === day ? 'now' : ''}" title="Deň ${i + 1}: ${rewardText(r)}">${i + 1}</span>`).join('')}</span>
    <span class="lr-claim">Vyzdvihni ${rewardText(REWARDS[day])}</span>
  `
}

export function claimLoginReward() {
  if (!isAvailable()) return
  const day = state.loginDay % REWARDS.length
  const r = REWARDS[day]

  if (r.coins) addCoins(r.coins)
  if (r.diamonds) addDiamonds(r.diamonds)
  let freezerFallback = false
  if (r.freezer) {
    if (state.streakFreezers < MAX_FREEZERS) {
      state.streakFreezers += r.freezer
      refreshStreakUi()
    } else {
      addCoins(FREEZER_FALLBACK_COINS)
      freezerFallback = true
    }
  }
  state.loginDay = (day + 1) % REWARDS.length
  state.loginLastClaim = getTodayString()
  saveAll()

  soundAchievement()
  showAchievementPopup({
    title: '🎁 Denná odmena',
    label: '🎁 Deň ' + (day + 1) + ' / ' + REWARDS.length,
    desc: (freezerFallback ? rewardText({ ...r, freezer: 0 }) + ' +' + FREEZER_FALLBACK_COINS + ' 🪙 (zmrazovače máš plné)' : rewardText(r)) +
      (day === REWARDS.length - 1 ? ' · Kolotoč začína odznova!' : ' · Príď zajtra!'),
  })
  render()
}
