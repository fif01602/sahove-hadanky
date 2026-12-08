// 📆 MESAČNÁ VÝZVA — počet vyriešených puzzle v aktuálnom mesiaci a tri stupne odmien
// (bronz / striebro / zlato). Odmena sa pripíše hneď po dosiahnutí stupňa.
// Počíta sa každé vyriešené puzzle (volá day-streak.js), nový mesiac začína od nuly.

import { state, saveAll } from './state.js'
import { addCoins, addDiamonds } from './coins.js'
import { showAchievementPopup } from './popup.js'
import { soundAchievement } from './audio.js'

const TIERS = [
  { target: 50,  icon: '🥉', name: 'Bronz',    coins: 100 },
  { target: 150, icon: '🥈', name: 'Striebro', coins: 250, diamonds: 10 },
  { target: 300, icon: '🥇', name: 'Zlato',    coins: 500, diamonds: 30 },
]
// „v januári“, „vo februári“ … (6. pád)
const IN_MONTH = ['v januári', 'vo februári', 'v marci', 'v apríli', 'v máji', 'v júni', 'v júli', 'v auguste', 'v septembri', 'v októbri', 'v novembri', 'v decembri']

const monthKey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')

const rewardText = t => [t.coins && '+' + t.coins + ' 🪙', t.diamonds && '+' + t.diamonds + ' 💎'].filter(Boolean).join(', ')

// nový mesiac → počítadlo od nuly
function syncMonth() {
  const k = monthKey()
  if (state.monthKey === k) return
  state.monthKey = k
  state.monthSolved = 0
  state.monthClaimed = 0
  saveAll()
}

export function recordMonthlySolve() {
  syncMonth()
  state.monthSolved++
  while (state.monthClaimed < TIERS.length && state.monthSolved >= TIERS[state.monthClaimed].target) {
    const t = TIERS[state.monthClaimed]
    state.monthClaimed++
    if (t.coins) addCoins(t.coins)
    if (t.diamonds) addDiamonds(t.diamonds)
    soundAchievement()
    showAchievementPopup({ title: '📆 Mesačná výzva!', label: t.icon + ' ' + t.name + ' — ' + t.target + ' puzzle', desc: rewardText(t) })
  }
  saveAll()
  renderMonthly()
}

export function renderMonthly() {
  const el = document.getElementById('monthlyChallenge')
  if (!el) return
  syncMonth()
  const now = new Date()
  const daysLeft = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate()
  const next = TIERS[state.monthClaimed]
  const goal = next ? next.target : TIERS[TIERS.length - 1].target
  const percent = Math.min(100, Math.round(state.monthSolved / goal * 100))
  el.innerHTML = `
    <div class="quest-item ${next ? '' : 'quest-done'}">
      <div class="quest-top">
        <span class="quest-label">${next ? '📆' : '✅'} Vyrieš ${goal} puzzle ${IN_MONTH[now.getMonth()]}</span>
        <span class="quest-reward">${next ? next.icon + ' ' + rewardText(next) : 'Všetko splnené!'}</span>
      </div>
      <div class="quest-track"><div class="quest-bar" style="width:${percent}%"></div></div>
      <div class="quest-progress">${state.monthSolved} / ${goal} · do konca mesiaca ${daysLeft === 0 ? 'posledný deň' : daysLeft === 1 ? '1 deň' : daysLeft < 5 ? daysLeft + ' dni' : daysLeft + ' dní'}</div>
      <div class="monthly-tiers">${TIERS.map((t, i) =>
        `<span class="${i < state.monthClaimed ? 'done' : ''}">${t.icon} ${t.target}</span>`).join('')}</div>
    </div>`
}
