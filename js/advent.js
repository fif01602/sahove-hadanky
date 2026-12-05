// ADVENTNÝ KALENDÁR — záložka v okne eventu. 24 okienok (1.–24. 12. 2026),
// každý deň sa odomkne jedno. Zmeškané okienko sa dá dobehnúť ešte 2 dni,
// potom prepadne. Okienka 1–4 idú otvoriť vždy — kalendár pribudol až 5. 12.

import { state, saveAll } from './state.js'
import { getTodayString } from './utils.js'
import { addCoins, addDiamonds } from './coins.js'
import { soundAchievement } from './audio.js'
import { launchConfetti } from './confetti.js'
import { showAchievementPopup } from './popup.js'
import { checkAchievements } from './achievements.js'
import { MAX_FREEZERS, refreshStreakUi } from './day-streak.js'
import { renderProfile, itemById } from './shop.js'

const YEAR_MONTH = '2026-12-'
const FREEZER_FALLBACK_COINS = 50 // keď je zásoba zmrazovačov plná
const CATCH_UP_DAYS = 2           // koľko dní dozadu sa dá zmeškané okienko ešte otvoriť
const ALWAYS_OPEN_UNTIL = 4       // okienka pred spustením kalendára (1.–4. 12.) neprepadajú

// Odmeny: coins 🪙, gifts 🎁, diamonds 💎, freezer ❄️, icon (exkluzívna ikona)
const REWARDS = {
  1:  { coins: 10 },
  2:  { gifts: 5 },
  3:  { diamonds: 2 },
  4:  { coins: 15 },
  5:  { gifts: 5 },
  6:  { gifts: 10, coins: 20, note: 'Mikuláš' },
  7:  { freezer: 1 },
  8:  { diamonds: 3 },
  9:  { coins: 20 },
  10: { gifts: 6 },
  11: { diamonds: 2 },
  12: { coins: 25 },
  13: { gifts: 6 },
  14: { freezer: 1 },
  15: { diamonds: 4 },
  16: { coins: 30 },
  17: { gifts: 8 },
  18: { diamonds: 3 },
  19: { coins: 30 },
  20: { gifts: 8 },
  21: { freezer: 1 },
  22: { diamonds: 5 },
  23: { gifts: 10, coins: 30 },
  24: { icon: 'icon_advent_angel', diamonds: 10, note: 'Štedrý deň' },
}

// Poradie okienok na kalendári — pomiešané ako na skutočnom adventnom kalendári
const LAYOUT = [7, 15, 2, 20, 11, 23, 4, 18, 13, 1, 9, 22, 16, 6, 24, 3, 12, 19, 8, 14, 21, 5, 17, 10]

const dayDate = day => YEAR_MONTH + String(day).padStart(2, '0')
const isOpened = day => state.adventOpened.includes(day)

// Miestny dátum 'YYYY-MM-DD' pred N dňami (rovnaký formát ako getTodayString)
function daysAgoString(n) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}

const isMissed = day => !isOpened(day) && day > ALWAYS_OPEN_UNTIL && dayDate(day) < daysAgoString(CATCH_UP_DAYS)
const isAvailable = day => !isOpened(day) && !isMissed(day) && getTodayString() >= dayDate(day)

// Má hráč dnes neotvorené okienko? (bodka na banneri eventu)
export function hasAdventWindowWaiting() {
  return Object.keys(REWARDS).map(Number).some(isAvailable)
}

function rewardParts(r) {
  const parts = []
  if (r.icon) parts.push(itemById(r.icon).value + ' ' + itemById(r.icon).name)
  if (r.coins) parts.push('+' + r.coins + ' 🪙')
  if (r.gifts) parts.push('+' + r.gifts + ' 🎁')
  if (r.diamonds) parts.push('+' + r.diamonds + ' 💎')
  if (r.freezer) parts.push('+' + r.freezer + ' ❄️')
  return parts
}

function rewardIcon(r) {
  if (r.icon) return itemById(r.icon).value
  if (r.freezer) return '❄️'
  if (r.diamonds) return '💎'
  if (r.gifts) return '🎁'
  return '🪙'
}

export function handleAdventClick(el) {
  const day = parseInt(el.dataset.day, 10)
  if (!isAvailable(day)) return
  const r = REWARDS[day]

  state.adventOpened.push(day)
  if (r.coins) addCoins(r.coins)
  if (r.diamonds) addDiamonds(r.diamonds)
  if (r.gifts) {
    state.giftCoins += r.gifts
    state.giftCoinsEarnedTotal += r.gifts
  }
  let freezerFallback = false
  if (r.freezer) {
    if (state.streakFreezers < MAX_FREEZERS) {
      state.streakFreezers += r.freezer
      refreshStreakUi()
    } else {
      addCoins(FREEZER_FALLBACK_COINS) // plná zásoba → namiesto zmrazovača mince
      freezerFallback = true
    }
  }
  if (r.icon && !state.ownedItems.includes(r.icon)) {
    state.ownedItems.push(r.icon)
    renderProfile()
  }
  saveAll()

  soundAchievement()
  if (day === 24) launchConfetti(4000)
  const desc = freezerFallback
    ? '+' + FREEZER_FALLBACK_COINS + ' 🪙 (zmrazovače máš plné)'
    : rewardParts(r).join(', ')
  showAchievementPopup({
    title: '📅 Adventný kalendár',
    label: '🎄 Okienko ' + day + (r.note ? ' · ' + r.note : ''),
    desc,
  })
  checkAchievements()
}

export function adventTabHtml() {
  const opened = state.adventOpened.length
  return `
    <p class="advent-intro">Každý deň do Vianoc sa otvorí jedno okienko. Zmeškané môžeš dobehnúť ešte <b>${CATCH_UP_DAYS} dni</b>, potom prepadne. <b>${opened} / 24</b></p>
    <div class="advent-grid">
      ${LAYOUT.map(windowHtml).join('')}
    </div>
    <p class="advent-note">❄️ Ak máš zmrazovače plné, dostaneš namiesto nich ${FREEZER_FALLBACK_COINS} 🪙. Okienko 24 skrýva exkluzívnu ikonu, ktorá sa nedá kúpiť.</p>
  `
}

function windowHtml(day) {
  const r = REWARDS[day]
  const today = dayDate(day) === getTodayString()
  if (isOpened(day)) {
    return `
      <div class="advent-window opened ${day === 24 ? 'big' : ''}" title="${rewardParts(r).join(', ')}">
        <span class="advent-reward">${rewardIcon(r)}</span>
        <span class="advent-day">${day}</span>
      </div>`
  }
  if (isAvailable(day)) {
    return `
      <button class="advent-window available ${today ? 'today' : ''} ${day === 24 ? 'big' : ''}" data-advent="open" data-day="${day}" title="Otvor okienko ${day}">
        <span class="advent-number">${day}</span>
      </button>`
  }
  if (isMissed(day)) {
    return `
      <div class="advent-window missed ${day === 24 ? 'big' : ''}" title="Okienko ${day} prepadlo">
        <span class="advent-number">${day}</span>
        <span class="advent-missed">Zmeškané</span>
      </div>`
  }
  return `
    <div class="advent-window locked ${day === 24 ? 'big' : ''}" title="Otvorí sa ${day}. 12.">
      <span class="advent-number">${day}</span>
      <span class="advent-lock">🔒</span>
    </div>`
}
