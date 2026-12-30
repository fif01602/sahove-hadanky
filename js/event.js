// LIMITOVANÝ EVENT — Vianočný event s minihrou „Jazdec a darčeky“.
// Jazdec má 8 ťahov, aby pozbieral 5 darčekov 🎁 na šachovnici 8×8.
// Každá hra stojí 1 lístok 🎟️ (max 5); keď ich je menej, každých 90 min
// sa doplní jeden. Darčekové mince 🎁 sa míňajú v eventovom obchode.

import { state, saveAll } from './state.js'
import { happyMult, times } from './happy-hour.js'
import { getTodayString } from './utils.js'
import { soundCorrect, soundSolved, soundAchievement } from './audio.js'
import { launchConfetti, previewEffect } from './confetti.js'
import { getEventItems, itemById, isOwned, CURRENCY_ICON, itemPreviewHtml, isEquipped, equipItem } from './shop.js'
import { applyBoardTheme } from './board-theme.js'
import { treeTabHtml, handleTreeClick } from './xmas-tree.js'
import { adventTabHtml, handleAdventClick, hasAdventWindowWaiting } from './advent.js'
import { checkAchievements } from './achievements.js'
import { fireworkTabHtml, handleFireworkClick, afterFireworkRender, isFireworkReleased } from './firework.js'
import { tradeTabHtml, handleTradeClick } from './xmas-trade.js'
import { BOOST_PRICE, BOOST_MULT, buyBoost, boostLeft, fmtBoost } from './coin-boost.js'
import { addHints, eventPackHtml, EVENT_PACK } from './hints.js'

export const EVENT = {
  id: 'xmas2026',
  name: '🎄 Vianočný event',
  start: '2026-12-03',
  end: '2027-01-06', // vrátane tohto dňa
}

const MAX_TICKETS = 5
const REFILL_MS = 90 * 60 * 1000 // 1 h 30 min na jeden lístok
const MOVES_PER_GAME = 8
const GIFTS_PER_GAME = 5
const ALL_GIFTS_BONUS = 1
const KNIGHT_JUMPS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]

let activeTab = 'game'
let game = null          // { knight, gifts: Set, movesLeft, collected, over, earned }
let pendingBuyId = null  // druhý klik na cenu = potvrdenie nákupu
let shopMessage = ''
let tickInterval = null

export function isEventActive() {
  const today = getTodayString()
  return today >= EVENT.start && today <= EVENT.end
}

function daysLeft() {
  const ms = new Date(EVENT.end + 'T00:00:00') - new Date(getTodayString() + 'T00:00:00')
  return Math.round(ms / 86400000) + 1
}

function daysLeftLabel() {
  const n = daysLeft()
  if (n === 1) return 'posledný deň!'
  if (n >= 2 && n <= 4) return 'ešte ' + n + ' dni'
  return 'ešte ' + n + ' dní'
}

// LÍSTKY ---------------------------------------------------------------

// Pripíše lístky, ktoré sa medzitým doplnili. Dopĺňanie beží len pod maximom;
// zvyšok rozbehnutého intervalu sa prenesie do ďalšieho lístka.
function refreshTickets() {
  if (state.eventTickets >= MAX_TICKETS) {
    state.eventTicketRefillAt = 0
    return
  }
  if (!state.eventTicketRefillAt) state.eventTicketRefillAt = Date.now()
  const gained = Math.floor((Date.now() - state.eventTicketRefillAt) / REFILL_MS)
  if (gained > 0) {
    state.eventTickets = Math.min(MAX_TICKETS, state.eventTickets + gained)
    state.eventTicketRefillAt = state.eventTickets >= MAX_TICKETS ? 0 : state.eventTicketRefillAt + gained * REFILL_MS
    saveAll()
  }
}

function msToNextTicket() {
  if (state.eventTickets >= MAX_TICKETS) return 0
  return Math.max(0, state.eventTicketRefillAt + REFILL_MS - Date.now())
}

function formatCountdown(ms) {
  const total = Math.ceil(ms / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return h + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0')
}

function spendTicket() {
  refreshTickets()
  if (state.eventTickets <= 0) return false
  if (state.eventTickets === MAX_TICKETS) state.eventTicketRefillAt = Date.now()
  state.eventTickets--
  saveAll()
  return true
}

// BANNER + OKNO --------------------------------------------------------

export function initEvent() {
  const modal = document.getElementById('eventModal')
  modal.addEventListener('click', onModalClick)
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modal.classList.contains('open')) closeEvent()
  })
  renderBanner()
  // Banner ukazuje lístky — stačí ho obnoviť raz za minútu.
  setInterval(renderBanner, 60 * 1000)
}

function renderBanner() {
  const banner = document.getElementById('eventBanner')
  if (!isEventActive()) {
    banner.hidden = true
    return
  }
  refreshTickets()
  banner.hidden = false
  banner.innerHTML = `
    <span class="event-banner-title">${EVENT.name}</span>
    <span class="event-banner-info">🎟️ ${state.eventTickets}/${MAX_TICKETS} · 🎁 ${state.giftCoins} · ${daysLeftLabel()}</span>
    ${hasAdventWindowWaiting() ? '<span class="event-banner-advent">📅 Okienko čaká!</span>' : ''}
  `
}

export function openEvent() {
  if (!isEventActive()) return
  pendingBuyId = null
  shopMessage = ''
  document.getElementById('streakPanel').classList.remove('open')
  document.getElementById('traderPanel').classList.remove('open')
  document.getElementById('eventModal').classList.add('open')
  document.getElementById('eventBackdrop').classList.add('open')
  renderEvent()
  clearInterval(tickInterval)
  tickInterval = setInterval(renderHeader, 1000) // odpočet do ďalšieho lístka
}

export function closeEvent() {
  clearInterval(tickInterval)
  document.getElementById('eventModal').classList.remove('open')
  document.getElementById('eventBackdrop').classList.remove('open')
  renderBanner()
}

function onModalClick(e) {
  const fwEl = e.target.closest('[data-fw]')
  if (fwEl) {
    const launch = handleFireworkClick(fwEl) === 'launch'
    renderEvent(launch)
    return
  }
  const tradeEl = e.target.closest('[data-xtrade]')
  if (tradeEl) {
    handleTradeClick(tradeEl)
    renderEvent()
    return
  }
  const adventEl = e.target.closest('[data-advent]')
  if (adventEl) {
    handleAdventClick(adventEl)
    renderEvent()
    return
  }
  const treeEl = e.target.closest('[data-tree]')
  if (treeEl) {
    handleTreeClick(treeEl)
    checkAchievements()
    renderEvent()
    return
  }
  const el = e.target.closest('[data-event]')
  if (!el) return
  const action = el.dataset.event
  if (action === 'close') { closeEvent(); return }
  if (action === 'tab') { activeTab = el.dataset.tab; pendingBuyId = null; shopMessage = '' }
  else if (action === 'play') startGame()
  else if (action === 'move') { moveKnight(parseInt(el.dataset.sq, 10)); return }
  else if (action === 'buy') buyItem(el.dataset.id)
  else if (action === 'boost') buyBoostClick()
  else if (action === 'hints') buyHintPack()
  else if (action === 'use') useItem(el.dataset.id)
  else if (action === 'preview') { const it = itemById(el.dataset.id); if (it) previewEffect(it.value); return }
  renderEvent()
}

function renderEvent(launchFirework = false) {
  // Ohňostroj je mini update — záložka sa ukáže až od jeho vydania.
  if (activeTab === 'firework' && !isFireworkReleased()) activeTab = 'game'
  const modal = document.getElementById('eventModal')
  modal.innerHTML = `
    <div id="eventHeader"></div>
    <div class="event-tabs">
      <button class="event-tab ${activeTab === 'game' ? 'active' : ''}" data-event="tab" data-tab="game">🎮 Hra</button>
      <button class="event-tab ${activeTab === 'tree' ? 'active' : ''}" data-event="tab" data-tab="tree">🎄 Stromček</button>
      <button class="event-tab ${activeTab === 'advent' ? 'active' : ''} ${hasAdventWindowWaiting() ? 'has-dot' : ''}" data-event="tab" data-tab="advent">📅 Kalendár</button>
      ${isFireworkReleased() ? `<button class="event-tab ${activeTab === 'firework' ? 'active' : ''}" data-event="tab" data-tab="firework">🎆 Ohňostroj</button>` : ''}
      <button class="event-tab ${activeTab === 'shop' ? 'active' : ''}" data-event="tab" data-tab="shop">🛍 Obchod</button>
      <button class="event-tab ${activeTab === 'trade' ? 'active' : ''}" data-event="tab" data-tab="trade">⇄ Výmenník</button>
    </div>
    <div id="eventContent">${tabContentHtml()}</div>
  `
  renderHeader()
  if (activeTab === 'firework') afterFireworkRender(launchFirework)
}

function tabContentHtml() {
  if (activeTab === 'game') return gameHtml()
  if (activeTab === 'tree') return treeTabHtml()
  if (activeTab === 'advent') return adventTabHtml()
  if (activeTab === 'firework') return fireworkTabHtml()
  if (activeTab === 'trade') return tradeTabHtml()
  return shopHtml()
}

// Hlavička sa prekresľuje každú sekundu (odpočet), preto je zvlášť.
function renderHeader() {
  const header = document.getElementById('eventHeader')
  if (!header) return
  const before = state.eventTickets
  refreshTickets()
  const tickets = Array.from({ length: MAX_TICKETS }, (_, i) =>
    `<span class="event-ticket ${i < state.eventTickets ? 'full' : ''}">🎟️</span>`).join('')
  const next = state.eventTickets < MAX_TICKETS
    ? `Ďalší lístok o <b>${formatCountdown(msToNextTicket())}</b>`
    : 'Lístky sú plné'
  header.innerHTML = `
    <div class="event-head">
      <div>
        <div class="event-title">${EVENT.name}</div>
        <div class="event-subtitle">Do ${formatDate(EVENT.end)} · ${daysLeftLabel()}</div>
      </div>
      <span class="event-gifts">🎁 ${state.giftCoins}</span>
      <button class="event-close" data-event="close" title="Zavrieť">✕</button>
    </div>
    <div class="event-tickets">
      <div class="event-ticket-row">${tickets}</div>
      <div class="event-ticket-next">${next}</div>
    </div>
  `
  // Doplnil sa lístok → obnov aj tlačidlo „Hrať“.
  if (state.eventTickets !== before && activeTab === 'game' && (!game || game.over)) {
    document.getElementById('eventContent').innerHTML = gameHtml()
  }
}

function formatDate(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return d + '. ' + m + '. ' + y
}

// MINIHRA --------------------------------------------------------------

const sqFile = sq => sq % 8
const sqRank = sq => Math.floor(sq / 8)

function knightTargets(sq) {
  return KNIGHT_JUMPS
    .map(([df, dr]) => [sqFile(sq) + df, sqRank(sq) + dr])
    .filter(([f, r]) => f >= 0 && f < 8 && r >= 0 && r < 8)
    .map(([f, r]) => r * 8 + f)
}

// Darčeky sa kladú na náhodnú cestu jazdca dlhú 8 ťahov (bez opakovania
// políčok), takže všetkých 5 sa vždy dá zobrať — treba len nájsť cestu.
function generateGame() {
  for (;;) {
    const start = Math.floor(Math.random() * 64)
    const path = [start]
    while (path.length <= MOVES_PER_GAME) {
      const options = knightTargets(path[path.length - 1]).filter(sq => !path.includes(sq))
      if (options.length === 0) break
      path.push(options[Math.floor(Math.random() * options.length)])
    }
    if (path.length <= MOVES_PER_GAME) continue
    const stops = path.slice(1).sort(() => Math.random() - 0.5).slice(0, GIFTS_PER_GAME)
    return { knight: start, gifts: new Set(stops), movesLeft: MOVES_PER_GAME, collected: 0, over: false, earned: 0 }
  }
}

function startGame() {
  if (game && !game.over) return
  if (!spendTicket()) return
  game = generateGame()
  state.eventGamesPlayed++
  saveAll()
}

function addGiftCoins(amount) {
  amount = times(amount, happyMult('event')) // 🎉 šťastná hodinka
  state.giftCoins += amount
  state.giftCoinsEarnedTotal += amount
  game.earned += amount
  saveAll()
}

function moveKnight(sq) {
  if (!game || game.over || !knightTargets(game.knight).includes(sq)) return
  game.knight = sq
  game.movesLeft--

  if (game.gifts.has(sq)) {
    game.gifts.delete(sq)
    game.collected++
    addGiftCoins(1) // pripíše sa hneď — zavretie okna o darček nepripraví
    soundCorrect()
    popGift(sq)
  }

  if (game.collected === GIFTS_PER_GAME) {
    addGiftCoins(ALL_GIFTS_BONUS)
    game.over = true
    state.eventPerfectGames++
    saveAll()
    soundSolved()
    launchConfetti(2500)
  } else if (game.movesLeft === 0) {
    game.over = true
    if (game.collected > 0) soundAchievement()
  }
  if (game.over) checkAchievements()

  // Jazdec sa presunie animáciou; šachovnicu prekreslíme až po nej.
  const knightEl = document.querySelector('.mg-knight')
  if (knightEl) knightEl.style.transform = `translate(${sqFile(sq) * 100}%, ${(7 - sqRank(sq)) * 100}%)`
  setTimeout(() => {
    document.getElementById('eventContent').innerHTML = gameHtml()
    renderHeader()
  }, 260)
}

function popGift(sq) {
  const cell = document.querySelector(`.mg-cell[data-sq="${sq}"]`)
  if (cell) cell.classList.add('gift-taken')
}

function boardHtml() {
  const targets = game.over ? [] : knightTargets(game.knight)
  let cells = ''
  // rank 7 hore, rank 0 dole — ako šachovnica z pohľadu bieleho
  for (let r = 7; r >= 0; r--) {
    for (let f = 0; f < 8; f++) {
      const sq = r * 8 + f
      const dark = (r + f) % 2 === 0
      const isTarget = targets.includes(sq)
      cells += `
        <div class="mg-cell ${dark ? 'xmas-dark' : 'xmas-light'} ${isTarget ? 'target' : ''}"
             data-sq="${sq}" ${isTarget ? 'data-event="move"' : ''}>
          ${game.gifts.has(sq) ? '<span class="mg-gift">🎁</span>' : ''}
        </div>`
    }
  }
  const knightPos = `translate(${sqFile(game.knight) * 100}%, ${(7 - sqRank(game.knight)) * 100}%)`
  return `
    <div class="mg-board">
      ${cells}
      <span class="mg-knight" style="transform:${knightPos}">♞&#xFE0E;</span>
    </div>`
}

function playButtonHtml(label) {
  refreshTickets()
  if (state.eventTickets > 0) {
    return `<button class="event-play" data-event="play">${label} <span>(🎟️ 1)</span></button>`
  }
  return `<button class="event-play" disabled>Žiadne lístky · ďalší o ${formatCountdown(msToNextTicket())}</button>`
}

function gameHtml() {
  if (!game) {
    return `
      <div class="mg-intro">
        <div class="mg-intro-art">♞&#xFE0E; 🎁 🎁 🎁</div>
        <h3>Jazdec a darčeky</h3>
        <p>Máš <b>${MOVES_PER_GAME} ťahov jazdcom</b>. Skáč ako jazdec v šachu a pozbieraj
        čo najviac z <b>${GIFTS_PER_GAME} darčekov</b> — stačí stúpiť na ich políčko.</p>
        <p>Každý darček = <b>1 🎁</b>. Všetkých ${GIFTS_PER_GAME} = bonus <b>+${ALL_GIFTS_BONUS} 🎁</b>.
        Všetky sa dajú zobrať vždy — treba len nájsť správnu cestu!</p>
        ${playButtonHtml('▶ Hrať')}
      </div>`
  }

  const status = `
    <div class="mg-status">
      <span>♞ Ťahy: <b>${game.movesLeft}</b> / ${MOVES_PER_GAME}</span>
      <span>🎁 Zobraté: <b>${game.collected}</b> / ${GIFTS_PER_GAME}</span>
    </div>`

  if (!game.over) return status + boardHtml()

  const perfect = game.collected === GIFTS_PER_GAME
  const title = perfect ? '🎉 Všetky darčeky!' : game.collected > 0 ? '🎁 Koniec hry' : '😢 Žiadny darček'
  const detail = perfect
    ? `${GIFTS_PER_GAME} 🎁 + bonus ${ALL_GIFTS_BONUS} 🎁`
    : `Zobral si ${game.collected} z ${GIFTS_PER_GAME} darčekov`
  return status + `
    <div class="mg-board-wrap">
      ${boardHtml()}
      <div class="mg-result">
        <div class="mg-result-title">${title}</div>
        <div class="mg-result-gain">+${game.earned} 🎁</div>
        <div class="mg-result-detail">${detail}</div>
        ${playButtonHtml('🔄 Hrať znova')}
      </div>
    </div>`
}

// EVENTOVÝ OBCHOD ------------------------------------------------------

function shopHtml() {
  const items = getEventItems(EVENT.id)
  return `
    <p class="event-shop-note">Limitované veci sa dajú kúpiť <b>len počas eventu</b>. Kúpené ti ostanú navždy.</p>
    ${shopMessage ? `<div class="shop-message">${shopMessage}</div>` : ''}
    ${boostCardHtml()}
    ${eventPackHtml({ attr: 'data-event="hints"', icon: '🎁', price: HINT_GIFTS, balance: state.giftCoins, pending: pendingBuyId === 'hints', cls: 'gifts' })}
    <div class="shop-grid">
      ${items.map(item => `
        <div class="shop-item rarity-event ${isUsed(item) ? 'is-equipped' : ''}">
          <div class="shop-item-preview">${previewHtml(item)}</div>
          <div class="shop-item-name">${item.name}</div>
          <div class="shop-item-rarity">Limitované</div>
          ${itemButtonHtml(item)}
        </div>`).join('')}
    </div>`
}

// ⚡ 2× mince na 15 minút (dá sa kupovať opakovane; ďalší nákup predĺži)
function boostCardHtml() {
  const left = boostLeft()
  const label = left ? `+15 min · 🎁 ${BOOST_PRICE}` : `🎁 ${BOOST_PRICE}`
  let btn
  if (state.giftCoins < BOOST_PRICE) btn = `<button class="shop-btn locked" disabled>${label}</button>`
  else if (pendingBuyId === 'boost') btn = `<button class="shop-btn confirm" data-event="boost">Kúpiť za ${BOOST_PRICE} 🎁?</button>`
  else btn = `<button class="shop-btn price gifts" data-event="boost">${label}</button>`
  return `
    <div class="xb-card ${left ? 'active' : ''}">
      <span class="xb-ico">⚡</span>
      <div class="xb-text">
        <b>${BOOST_MULT}× mince na 15 minút</b>
        <small>${left ? `Beží ešte <b>${fmtBoost(left)}</b> — ďalší nákup pridá 15 minút` : 'Za úlohy dostaneš dvojnásobok mincí. So šťastnou hodinkou platí vyšší násobič.'}</small>
      </div>
      ${btn}
    </div>`
}

const HINT_GIFTS = 15 // 💡 balíček za 🎁
function buyHintPack() {
  if (!isEventActive() || state.giftCoins < HINT_GIFTS) return
  if (pendingBuyId !== 'hints') { pendingBuyId = 'hints'; shopMessage = ''; return }
  pendingBuyId = null
  state.giftCoins -= HINT_GIFTS
  addHints(EVENT_PACK)
  shopMessage = `💡 +${EVENT_PACK} nápovied!`
  saveAll()
  soundAchievement()
}

function buyBoostClick() {
  if (!isEventActive() || state.giftCoins < BOOST_PRICE) return
  if (pendingBuyId !== 'boost') { pendingBuyId = 'boost'; shopMessage = ''; return }
  pendingBuyId = null
  if (buyBoost()) { shopMessage = '⚡ 2× mince zapnuté!'; soundAchievement() }
}

function previewHtml(item) {
  if (item.type === 'board') {
    return `<span class="mg-board-preview">${Array.from({ length: 16 }, (_, i) =>
      `<span class="${(Math.floor(i / 4) + i) % 2 === 0 ? 'xmas-light' : 'xmas-dark'}"></span>`).join('')}</span>`
  }
  if (item.type === 'effect') {
    return `<span class="fx-preview"><span class="fx-emoji">${item.emoji}</span>
      <button class="fx-play" data-event="preview" data-id="${item.id}" title="Vyskúšať">▶ Ukážka</button></span>`
  }
  return itemPreviewHtml(item)
}

function isUsed(item) {
  if (item.type === 'board') return localStorage.getItem('boardTheme') === item.value
  return isEquipped(item)
}

function itemButtonHtml(item) {
  if (isUsed(item)) return `<button class="shop-btn equipped" disabled>✓ Používaš</button>`
  if (isOwned(item)) return `<button class="shop-btn equip" data-event="use" data-id="${item.id}">Použiť</button>`
  const icon = CURRENCY_ICON[item.currency]
  if (state.giftCoins < item.price) return `<button class="shop-btn locked" disabled>${icon} ${item.price}</button>`
  if (pendingBuyId === item.id) {
    return `<button class="shop-btn confirm" data-event="buy" data-id="${item.id}">Kúpiť za ${item.price} ${icon}?</button>`
  }
  return `<button class="shop-btn price gifts" data-event="buy" data-id="${item.id}">${icon} ${item.price}</button>`
}

function buyItem(id) {
  const item = itemById(id)
  if (!item || isOwned(item) || !isEventActive() || state.giftCoins < item.price) return
  if (pendingBuyId !== id) {
    pendingBuyId = id
    shopMessage = ''
    return
  }
  state.giftCoins -= item.price
  state.ownedItems.push(item.id)
  pendingBuyId = null
  shopMessage = '🎉 Kúpené: ' + item.name + '!'
  saveAll()
  soundAchievement()
  useItem(id)
  checkAchievements()
}

function useItem(id) {
  const item = itemById(id)
  if (!item || !isOwned(item)) return
  if (item.type === 'board') applyBoardTheme(item.value)
  else equipItem(item.id) // ikona, rámček, meno, efekt aj figúrky
}
