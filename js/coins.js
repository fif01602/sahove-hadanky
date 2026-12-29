import { state } from './state.js'
import { happyMult, times } from './happy-hour.js'
import { boostMult } from './coin-boost.js'
import { themeDayMult } from './theme-day.js'
import { updateBonusPoints } from './stats-ui.js'
import { areAnimationsOn } from './settings.js'
import { recordDay } from './day-stats.js'

// Odmena v minciach podľa ratingu puzzle: 0–1000 → 1, 1001–2000 → 2, 2001+ → 3.
export function getCoinReward(puzzleRating) {
  const r = parseInt(puzzleRating) || 0
  if (r <= 1000) return 1
  if (r <= 2000) return 2
  return 3
}

// Pripíše mince za aktuálne vyriešené puzzle a vráti, koľko ich pribudlo.
export function awardPuzzleCoins() {
  // 🎉 šťastná hodinka / ⚡ boost z Vianočného obchodu — nenásobia sa, platí vyšší
  // 🧭 téma dňa = ešte 2× navyše
  const reward = times(getCoinReward(state.currentPuzzle.rating) * themeDayMult(), Math.max(happyMult('coins'), boostMult()))
  addCoins(reward)
  return reward
}

export function addCoins(amount) {
  state.coins += amount
  state.coinsEarnedTotal += amount
  recordDay({ coins: amount })
  // Uložiť hneď — Puzzle Rush volá saveAll() až na konci kola.
  localStorage.setItem('coins', state.coins)
  localStorage.setItem('coinsEarnedTotal', state.coinsEarnedTotal)
  updateCoinsDisplay()
  showWalletGain('coinsWallet', amount, '🪙')
}

export function updateCoinsDisplay() {
  document.getElementById('coinsAmount').textContent = state.coins
}

// noBonus = true → bez násobiča šťastnej hodinky (napr. darček z hodinky)
export function addDiamonds(amount, noBonus = false) {
  if (amount <= 0) return
  if (!noBonus) amount = times(amount, happyMult('diamonds')) // 🎉 šťastná hodinka
  state.diamonds += amount
  state.diamondsEarnedTotal += amount
  localStorage.setItem('diamonds', state.diamonds)
  localStorage.setItem('diamondsEarnedTotal', state.diamondsEarnedTotal)
  updateDiamondsDisplay()
  showWalletGain('diamondsWallet', amount, '💎')
}

export function updateDiamondsDisplay() {
  document.getElementById('diamondsAmount').textContent = state.diamonds
}

// Výmena (mince ↔ diamanty, ⚡ → mince) mení LEN zostatky, nie celkovo
// zarobené sumy — inak by sa achievementy za zarobené dali „vymeniť“ dookola.
export function exchangeBalances(coinsDelta, diamondsDelta, bonusDelta = 0) {
  state.coins += coinsDelta
  state.diamonds += diamondsDelta
  state.bonusPoints += bonusDelta
  localStorage.setItem('coins', state.coins)
  localStorage.setItem('diamonds', state.diamonds)
  localStorage.setItem('bonusPoints', state.bonusPoints)
  updateCoinsDisplay()
  updateDiamondsDisplay()
  updateBonusPoints()
  if (coinsDelta > 0) showWalletGain('coinsWallet', coinsDelta, '🪙')
  if (diamondsDelta > 0) showWalletGain('diamondsWallet', diamondsDelta, '💎')
}

// Platba v obchode — tiež mení len zostatok (achievementy za zarobené ostanú).
export function spend(currency, amount) {
  if (currency === 'coins') exchangeBalances(-amount, 0)
  else exchangeBalances(0, -amount)
}

// Krátka animácia položky v peňaženke + vyletujúce „+N 🪙/💎“.
function showWalletGain(walletId, amount, icon) {
  const wallet = document.getElementById(walletId)
  wallet.classList.remove('bump')
  void wallet.offsetWidth // reštart animácie, ak prišli odmeny tesne po sebe
  wallet.classList.add('bump')

  // Bez animácií by sa „+N“ nikdy neodstránilo (maže sa na animationend)
  if (!areAnimationsOn()) return

  const gain = document.createElement('span')
  gain.className = 'wallet-gain'
  gain.textContent = '+' + amount + ' ' + icon
  // Viac ziskov naraz (puzzle + quest) vyletí postupne, nie cez seba.
  gain.style.animationDelay = wallet.querySelectorAll('.wallet-gain').length * 0.4 + 's'
  wallet.appendChild(gain)
  gain.addEventListener('animationend', () => gain.remove())
}
