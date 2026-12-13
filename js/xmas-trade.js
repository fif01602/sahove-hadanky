// ⇄ VIANOČNÝ VÝMENNÍK — záložka v okne Vianočného eventu.
// Darčekové mince 🎁 sa dajú len PREDAŤ za mince 🪙 (kúpiť sa nedajú):
// 5 🎁 = 1 🪙, najviac 10 🎁 za deň.

import { state, saveAll } from './state.js'
import { exchangeBalances } from './coins.js'
import { getTodayString } from './utils.js'
import { soundCorrect } from './audio.js'

export const GIFTS_PER_COIN = 5
export const DAILY_LIMIT = 10 // 🎁 za deň

let message = ''

function today() {
  const t = getTodayString()
  if (state.xmasTrade.day !== t) state.xmasTrade = { day: t, sold: 0 }
  return state.xmasTrade
}

// Koľko 🎁 sa dá dnes ešte predať (vždy po celých päťkách)
function sellableNow() {
  const left = DAILY_LIMIT - today().sold
  const can = Math.min(left, state.giftCoins)
  return Math.floor(can / GIFTS_PER_COIN) * GIFTS_PER_COIN
}

function sell(gifts) {
  gifts = Math.floor(gifts / GIFTS_PER_COIN) * GIFTS_PER_COIN
  if (gifts <= 0 || gifts > sellableNow()) return
  const coins = gifts / GIFTS_PER_COIN
  state.giftCoins -= gifts
  today().sold += gifts
  saveAll()
  exchangeBalances(coins, 0)
  soundCorrect()
  message = `✅ Predal si ${gifts} 🎁 a dostal si ${coins} 🪙.`
}

export function handleTradeClick(el) {
  const n = parseInt(el.dataset.n, 10)
  if (el.dataset.xtrade === 'sell') sell(n)
}

export function tradeTabHtml() {
  const t = today()
  const left = DAILY_LIMIT - t.sold
  const max = sellableNow()
  const opts = [...new Set([GIFTS_PER_COIN, max])].filter(n => n > 0 && n <= max)
  const html = `
    <div class="xt-box">
      <div class="xt-rate"><span>${GIFTS_PER_COIN} 🎁</span><b>→</b><span>1 🪙</span></div>
      <p class="xt-note">Darčekové mince sa dajú len <b>predať</b> za mince — kúpiť sa nedajú.</p>
      <div class="xt-row">
        <span>Máš: <b>${state.giftCoins} 🎁</b></span>
        <span>Dnes môžeš predať ešte: <b>${left} 🎁</b> / ${DAILY_LIMIT}</span>
      </div>
      <div class="xt-bar"><span style="width:${Math.round(t.sold / DAILY_LIMIT * 100)}%"></span></div>
      ${message ? `<div class="shop-message">${message}</div>` : ''}
      <div class="xt-buttons">
        ${opts.length ? opts.map(n => `<button class="xt-sell" data-xtrade="sell" data-n="${n}">Predať ${n} 🎁 → ${n / GIFTS_PER_COIN} 🪙</button>`).join('')
          : `<button class="xt-sell" disabled>${left <= 0 ? 'Dnešný limit je vyčerpaný — príď zajtra' : `Potrebuješ aspoň ${GIFTS_PER_COIN} 🎁`}</button>`}
      </div>
    </div>`
  message = ''
  return html
}
