// ⚡ BOOST MINCÍ — kupuje sa vo Vianočnom obchode za 🎁 a v obchode Exploring Masters za 🏆: 2× mince za úlohy na 15 minút.
// Ďalší nákup predĺži bežiaci boost o ďalších 15 minút.
// So šťastnou hodinkou sa nenásobí — platí vyšší z násobičov (coins.js).
// Odpočet sa ukazuje ako odznak pri peňaženke mincí.

import { state, saveAll } from './state.js'

export const BOOST_PRICE = 50            // 🎁
export const BOOST_TROPHIES = 3          // 🏆 (obchod Exploring Masters)
export const BOOST_MS = 15 * 60 * 1000   // 15 minút
export const BOOST_MULT = 2

export const boostLeft = () => Math.max(0, (state.coinBoostUntil || 0) - Date.now())
export const boostMult = () => boostLeft() > 0 ? BOOST_MULT : 1

// currency: 'giftCoins' (🎁) alebo 'trophies' (🏆)
export function buyBoost(currency = 'giftCoins', price = BOOST_PRICE) {
  if ((state[currency] || 0) < price) return false
  state[currency] -= price
  state.coinBoostUntil = Math.max(Date.now(), state.coinBoostUntil || 0) + BOOST_MS
  saveAll()
  renderBadge()
  return true
}

// Darček (napr. 🎒 denná výbava): pridá boost zadarmo
export function giftBoost(ms) {
  state.coinBoostUntil = Math.max(Date.now(), state.coinBoostUntil || 0) + ms
  saveAll()
  renderBadge()
}

export function fmtBoost(ms) {
  const t = Math.ceil(ms / 1000)
  return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0')
}

function renderBadge() {
  const wallet = document.getElementById('coinsWallet')
  if (!wallet) return
  let b = document.getElementById('coinBoostBadge')
  const left = boostLeft()
  if (!left) { if (b) b.remove(); return }
  if (!b) {
    b = document.createElement('span')
    b.id = 'coinBoostBadge'
    b.title = '⚡ 2× mince za úlohy'
    wallet.appendChild(b)
  }
  b.textContent = `⚡2× ${fmtBoost(left)}`
}

export function initCoinBoost() {
  renderBadge()
  setInterval(renderBadge, 1000)
}
