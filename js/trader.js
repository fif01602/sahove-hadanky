// VÝMENNÍK — kúpa 1 💎 za 15 🪙, predaj 1 💎 za 10 🪙
// a ⚡ bonusové body → mince (5 ⚡ = 1 🪙, len týmto smerom).
// Otvára sa klikom na peňaženku pod nadpisom.

import { state, saveAll } from './state.js'
import { exchangeBalances } from './coins.js'

// Kúpa je drahšia ako predaj, takže na výmene tam a späť sa nedá zarobiť.
export const DIAMOND_BUY_PRICE = 15  // 🪙 za 1 💎
export const DIAMOND_SELL_PRICE = 10 // 🪙 za predaný 1 💎
export const BONUS_PER_COIN = 5

let direction = 'buy' // 'buy' = 🪙 → 💎, 'sell' = 💎 → 🪙, 'bonus' = ⚡ → 🪙
let amount = 1        // počet kupovaných/predávaných diamantov, pri 'bonus' počet získaných mincí
let lastResult = ''

export function initTrader() {
  const panel = document.getElementById('traderPanel')

  panel.addEventListener('click', e => {
    const el = e.target.closest('[data-trade]')
    if (!el) return
    const action = el.dataset.trade
    if (action === 'buy' || action === 'sell' || action === 'bonus') {
      direction = action
      amount = Math.min(Math.max(amount, 1), Math.max(maxAmount(), 1))
    }
    else if (action === 'minus') amount = Math.max(1, amount - 1)
    else if (action === 'plus') amount = amount + 1
    else if (action === 'set') amount = parseInt(el.dataset.value, 10)
    else if (action === 'max') amount = Math.max(1, maxAmount())
    else if (action === 'confirm') { confirmTrade(); return }
    else if (action === 'close') { closeTrader(); return }
    lastResult = ''
    renderTrader()
  })

  panel.addEventListener('input', e => {
    if (e.target.id !== 'tradeAmount') return
    amount = Math.max(1, parseInt(e.target.value, 10) || 1)
    lastResult = ''
    renderSummary()
  })

  // composedPath() namiesto e.target.closest(): tlačidlá v paneli ho po kliknutí
  // prekreslia, takže e.target už nie je v DOM a vyzeralo by to ako klik mimo.
  document.addEventListener('click', e => {
    if (!panel.classList.contains('open')) return
    const inside = e.composedPath().some(n => n === panel || (n.dataset && n.dataset.action === 'toggleTrader'))
    if (!inside) closeTrader()
  })
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && panel.classList.contains('open')) closeTrader()
  })
}

export function toggleTrader() {
  const panel = document.getElementById('traderPanel')
  if (panel.classList.contains('open')) {
    closeTrader()
    return
  }
  lastResult = ''
  amount = 1
  panel.classList.add('open')
  renderTrader()
}

function closeTrader() {
  document.getElementById('traderPanel').classList.remove('open')
}

function maxAmount() {
  if (direction === 'buy') return Math.floor(state.coins / DIAMOND_BUY_PRICE)
  if (direction === 'bonus') return Math.floor(state.bonusPoints / BONUS_PER_COIN)
  return state.diamonds
}

// Čo hráč zaplatí a čo dostane pri aktuálnom smere a množstve.
function quote() {
  if (direction === 'buy') return { payAmount: amount * DIAMOND_BUY_PRICE, payIcon: '🪙', getAmount: amount, getIcon: '💎', have: state.coins }
  if (direction === 'bonus') return { payAmount: amount * BONUS_PER_COIN, payIcon: '⚡', getAmount: amount, getIcon: '🪙', have: state.bonusPoints }
  return { payAmount: amount, payIcon: '💎', getAmount: amount * DIAMOND_SELL_PRICE, getIcon: '🪙', have: state.diamonds }
}

function confirmTrade() {
  const q = quote()
  if (q.have < q.payAmount) return
  if (direction === 'buy') exchangeBalances(-q.payAmount, q.getAmount)
  else if (direction === 'bonus') exchangeBalances(q.getAmount, 0, -q.payAmount)
  else exchangeBalances(q.getAmount, -q.payAmount)
  saveAll()
  lastResult = '✅ Vymenené: ' + q.payAmount + ' ' + q.payIcon + ' → ' + q.getAmount + ' ' + q.getIcon
  amount = Math.min(amount, Math.max(maxAmount(), 1))
  renderTrader()
}

const LABELS = {
  buy: 'Koľko diamantov kúpiť?',
  sell: 'Koľko diamantov predať?',
  bonus: 'Koľko mincí získať za ⚡ bonusové body?',
}

function renderTrader() {
  const panel = document.getElementById('traderPanel')
  const presets = [1, 5, 10]
  panel.innerHTML = `
    <div class="trader-head">
      <div>
        <div class="trader-title">⇄ Výmenník</div>
        <div class="trader-rate">Kúpa 1 💎 = ${DIAMOND_BUY_PRICE} 🪙 · Predaj 1 💎 = ${DIAMOND_SELL_PRICE} 🪙 · ${BONUS_PER_COIN} ⚡ = 1 🪙</div>
      </div>
      <button class="trader-close" data-trade="close" title="Zavrieť">✕</button>
    </div>

    <div class="trader-tabs">
      <button class="trader-tab ${direction === 'buy' ? 'active' : ''}" data-trade="buy">🪙 → 💎</button>
      <button class="trader-tab ${direction === 'sell' ? 'active' : ''}" data-trade="sell">💎 → 🪙</button>
      <button class="trader-tab ${direction === 'bonus' ? 'active' : ''}" data-trade="bonus">⚡ → 🪙</button>
    </div>

    <div class="trader-label">${LABELS[direction]}</div>
    <div class="trader-stepper">
      <button data-trade="minus">−</button>
      <input id="tradeAmount" type="number" min="1" step="1" value="${amount}" inputmode="numeric">
      <button data-trade="plus">+</button>
    </div>
    <div class="trader-presets">
      ${presets.map(v => `<button data-trade="set" data-value="${v}">${v} ${direction === 'bonus' ? '🪙' : '💎'}</button>`).join('')}
      <button data-trade="max">Max (${maxAmount()})</button>
    </div>

    <div id="traderSummary"></div>
  `
  renderSummary()
}

// Súhrn sa prekresľuje zvlášť, aby písanie do políčka nestratilo fokus.
function renderSummary() {
  const q = quote()
  const enough = q.have >= q.payAmount
  const missing = q.payAmount - q.have
  document.getElementById('traderSummary').innerHTML = `
    <div class="trader-summary">
      <div class="trader-side pay">
        <span class="trader-side-label">Zaplatíš</span>
        <span class="trader-side-value">${q.payAmount} ${q.payIcon}</span>
      </div>
      <span class="trader-arrow">→</span>
      <div class="trader-side get">
        <span class="trader-side-label">Dostaneš</span>
        <span class="trader-side-value">${q.getAmount} ${q.getIcon}</span>
      </div>
    </div>
    <div class="trader-balance">Máš: ${state.coins} 🪙 · ${state.diamonds} 💎 · ${state.bonusPoints} ⚡</div>
    <button class="trader-confirm" data-trade="confirm" ${enough ? '' : 'disabled'}>
      ${enough ? 'Vymeniť' : 'Chýba ti ' + missing + ' ' + q.payIcon}
    </button>
    ${lastResult ? `<div class="trader-result">${lastResult}</div>` : ''}
  `
}
