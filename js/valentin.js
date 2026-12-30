// 💘 VALENTÍNSKY MINI EVENT (12. 2. 2027 20:00 → 15. 2. 2027 20:00)
// Beží počas Exploring Masters, ale má vlastný ružový banner a okno.
//  • 💝 srdiečka: +1 za úlohu bez chyby (bežná, Rush, tréning, denná),
//    +3 za dennú výzvu, +2 za partiu majstra, akadémia = koľko ⭐ dá do passu.
//    Z týchto zdrojov najviac 30 💝 za deň.
//  • Minihra „Strelec a srdiečka“: strelec má 6 ťahov na 5 srdiečok.
//    Lístky 🎟️: max 3, každé 2 hodiny sa doplní jeden.
//  • Obchod za 💝 — limitované veci, kúpené ostanú navždy.
// Lokálne sa dá vyskúšať pred vydaním cez ?valentin=1 (?valentin=0 vypne).

import { state, saveAll } from './state.js'
import { getTodayString } from './utils.js'
import { soundCorrect, soundSolved, soundAchievement } from './audio.js'
import { launchConfetti, previewEffect } from './confetti.js'
import { getEventItems, itemById, isOwned, itemPreviewHtml, isEquipped, equipItem } from './shop.js'
import { applyBoardTheme } from './board-theme.js'
import { checkAchievements } from './achievements.js'
import { happyMult, times } from './happy-hour.js'
import { addHints, eventPackHtml, EVENT_PACK } from './hints.js'

export const VALENTIN = {
  id: 'valentin2027',
  name: '💘 Valentínsky event',
  start: '2027-02-12T20:00:00',
  end: '2027-02-15T20:00:00',
}

const DAILY_CAP = 30
const MAX_TICKETS = 3
const REFILL_MS = 2 * 60 * 60 * 1000
const MOVES_PER_GAME = 6
const HEARTS_PER_GAME = 5
const ALL_HEARTS_BONUS = 2
const DIRS = [[1, 1], [1, -1], [-1, 1], [-1, -1]]

const $ = id => document.getElementById(id)
const v = () => state.val

let activeTab = 'game'
let game = null          // { bishop, hearts: Set, movesLeft, collected, over, earned }
let pendingBuyId = null
let shopMessage = ''
let tickInterval = null

// ---------- čas eventu ----------

const isLocal = () => location.hostname === 'localhost' || location.hostname === '127.0.0.1'

function isPreview() {
  if (!isLocal()) return false
  const p = new URLSearchParams(location.search).get('valentin')
  if (p === '1') localStorage.setItem('valentinPreview', '1')
  if (p === '0') localStorage.removeItem('valentinPreview')
  return localStorage.getItem('valentinPreview') === '1'
}

export function isValentinActive() {
  const now = Date.now()
  const started = now >= new Date(VALENTIN.start).getTime() || isPreview()
  return started && now < new Date(VALENTIN.end).getTime()
}

function timeLeftLabel() {
  const ms = new Date(VALENTIN.end).getTime() - Date.now()
  const h = Math.max(1, Math.ceil(ms / 3600000))
  if (h <= 24) return h === 1 ? 'posledná hodina!' : `ešte ${h} h`
  const d = Math.ceil(h / 24)
  return d >= 2 && d <= 4 ? `ešte ${d} dni` : `ešte ${d} dní`
}

// ---------- srdiečka 💝 ----------

function resetDay() {
  const today = getTodayString()
  if (v().day !== today) { v().day = today; v().today = 0 }
}

// Pripíše srdiečka (počas šťastnej hodinky s eventovým bonusom 2×) a vráti, koľko pribudlo.
function addHearts(n) {
  n = times(n, happyMult('event'))
  v().hearts += n
  v().earned += n
  saveAll()
  return n
}

// Odmena za hranie mimo minihry (úlohy, denná výzva, majstri, akadémia) — s denným limitom.
export function valEarn(n) {
  if (!isValentinActive() || n <= 0) return
  resetDay()
  const add = Math.min(n, DAILY_CAP - v().today)
  if (add <= 0) return
  v().today += add
  addHearts(add)
  renderBanner()
}

// ---------- lístky ----------

function refreshTickets() {
  if (v().tickets >= MAX_TICKETS) { v().refillAt = 0; return }
  if (!v().refillAt) v().refillAt = Date.now()
  const gained = Math.floor((Date.now() - v().refillAt) / REFILL_MS)
  if (gained > 0) {
    v().tickets = Math.min(MAX_TICKETS, v().tickets + gained)
    v().refillAt = v().tickets >= MAX_TICKETS ? 0 : v().refillAt + gained * REFILL_MS
    saveAll()
  }
}

const msToNextTicket = () => v().tickets >= MAX_TICKETS ? 0 : Math.max(0, v().refillAt + REFILL_MS - Date.now())

function formatCountdown(ms) {
  const t = Math.ceil(ms / 1000)
  return Math.floor(t / 3600) + ':' + String(Math.floor((t % 3600) / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0')
}

function spendTicket() {
  refreshTickets()
  if (v().tickets <= 0) return false
  if (v().tickets === MAX_TICKETS) v().refillAt = Date.now()
  v().tickets--
  saveAll()
  return true
}

// ---------- banner + okno ----------

export function initValentin() {
  const modal = $('valModal')
  modal.addEventListener('click', onModalClick)
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modal.classList.contains('open')) closeValentin()
  })
  renderBanner()
  // banner sa sám ukáže v čase vydania a skryje na konci
  setInterval(renderBanner, 30 * 1000)
}

function renderBanner() {
  const banner = $('valBanner')
  if (!banner) return
  if (!isValentinActive()) {
    banner.hidden = true
    if ($('valModal').classList.contains('open')) closeValentin()
    return
  }
  refreshTickets()
  banner.hidden = false
  banner.innerHTML = `
    <span class="val-banner-title">${VALENTIN.name}</span>
    <span class="val-banner-info">🎟️ ${v().tickets}/${MAX_TICKETS} · 💝 ${v().hearts} · ${timeLeftLabel()}</span>`
}

export function openValentin() {
  if (!isValentinActive()) return
  pendingBuyId = null
  shopMessage = ''
  $('valModal').classList.add('open')
  $('valBackdrop').classList.add('open')
  renderModal()
  clearInterval(tickInterval)
  tickInterval = setInterval(renderHeader, 1000)
}

export function closeValentin() {
  clearInterval(tickInterval)
  $('valModal').classList.remove('open')
  $('valBackdrop').classList.remove('open')
  renderBanner()
}

function onModalClick(e) {
  const el = e.target.closest('[data-val]')
  if (!el) return
  const action = el.dataset.val
  if (action === 'close') { closeValentin(); return }
  if (action === 'tab') { activeTab = el.dataset.tab; pendingBuyId = null; shopMessage = '' }
  else if (action === 'play') startGame()
  else if (action === 'move') { moveBishop(parseInt(el.dataset.sq, 10)); return }
  else if (action === 'buy') buyItem(el.dataset.id)
  else if (action === 'hints') buyHintPack()
  else if (action === 'use') useItem(el.dataset.id)
  else if (action === 'preview') { const it = itemById(el.dataset.id); if (it) previewEffect(it.value); return }
  renderModal()
}

function renderModal() {
  $('valModal').innerHTML = `
    <div id="valHeader"></div>
    <div class="event-tabs">
      <button class="event-tab ${activeTab === 'game' ? 'active' : ''}" data-val="tab" data-tab="game">🎮 Hra</button>
      <button class="event-tab ${activeTab === 'shop' ? 'active' : ''}" data-val="tab" data-tab="shop">🛍 Obchod</button>
      <button class="event-tab ${activeTab === 'help' ? 'active' : ''}" data-val="tab" data-tab="help">💝 Ako získať</button>
    </div>
    <div id="valContent">${activeTab === 'game' ? gameHtml() : activeTab === 'shop' ? shopHtml() : helpHtml()}</div>`
  renderHeader()
}

function renderHeader() {
  const header = $('valHeader')
  if (!header) return
  if (!isValentinActive()) { closeValentin(); return }
  const before = v().tickets
  refreshTickets()
  resetDay()
  const tickets = Array.from({ length: MAX_TICKETS }, (_, i) =>
    `<span class="event-ticket ${i < v().tickets ? 'full' : ''}">🎟️</span>`).join('')
  const next = v().tickets < MAX_TICKETS ? `Ďalší lístok o <b>${formatCountdown(msToNextTicket())}</b>` : 'Lístky sú plné'
  header.innerHTML = `
    <div class="event-head">
      <div>
        <div class="event-title">${VALENTIN.name}</div>
        <div class="event-subtitle">Do 15. 2. 2027 20:00 · ${timeLeftLabel()}</div>
      </div>
      <span class="event-gifts val-hearts">💝 ${v().hearts}</span>
      <button class="event-close" data-val="close" title="Zavrieť">✕</button>
    </div>
    <div class="event-tickets">
      <div class="event-ticket-row">${tickets}</div>
      <div class="event-ticket-next">${next}</div>
    </div>
    <div class="val-cap">Dnes z úloh: <b>${v().today}</b> / ${DAILY_CAP} 💝
      <span class="val-cap-bar"><span style="width:${Math.round(v().today / DAILY_CAP * 100)}%"></span></span></div>`
  if (v().tickets !== before && activeTab === 'game' && (!game || game.over)) $('valContent').innerHTML = gameHtml()
}

function helpHtml() {
  return `
    <div class="val-help">
      <h3>Ako získať srdiečka 💝</h3>
      <ul>
        <li>🧩 Úloha vyriešená <b>bez chyby a nápovedy</b> (aj Rush, tréning a denná) — <b>+1 💝</b></li>
        <li>📅 Dokončená denná výzva — <b>+3 💝</b></li>
        <li>♟️ Dohraná partia majstra — <b>+2 💝</b></li>
        <li>🎓 Hviezdičky v Šachovej akadémii — <b>+1 💝</b> za každú novú ⭐</li>
      </ul>
      <p>Z týchto zdrojov môžeš za deň získať najviac <b>${DAILY_CAP} 💝</b>.</p>
      <ul>
        <li>🏹 Minihra <b>Strelec a srdiečka</b> — každé srdiečko <b>+1 💝</b>, všetkých ${HEARTS_PER_GAME} = bonus <b>+${ALL_HEARTS_BONUS} 💝</b>. Tu limit neplatí, stačia lístky 🎟️.</li>
      </ul>
      <p class="val-help-note">Srdiečka miň v 🛍 obchode — po skončení eventu sa už kupovať nedá.</p>
    </div>`
}

// ---------- minihra: Strelec a srdiečka ----------

const sqFile = sq => sq % 8
const sqRank = sq => Math.floor(sq / 8)

// Všetky políčka, kam strelec dôjde (kĺže sa po diagonále až po okraj).
function bishopTargets(sq) {
  const out = []
  for (const [df, dr] of DIRS) {
    let f = sqFile(sq) + df, r = sqRank(sq) + dr
    while (f >= 0 && f < 8 && r >= 0 && r < 8) { out.push(r * 8 + f); f += df; r += dr }
  }
  return out
}

// Políčka, cez ktoré strelec prejde z a do b (vrátane cieľa) — srdiečka po ceste zbiera.
function pathSquares(a, b) {
  const df = Math.sign(sqFile(b) - sqFile(a)), dr = Math.sign(sqRank(b) - sqRank(a))
  const out = []
  let f = sqFile(a) + df, r = sqRank(a) + dr
  while (true) { const sq = r * 8 + f; out.push(sq); if (sq === b) break; f += df; r += dr }
  return out
}

// Srdiečka sa kladú na zastávky náhodnej cesty strelca (6 ťahov, bez opakovania
// políčok), takže všetkých 5 sa dá zobrať vždy.
function generateGame() {
  for (;;) {
    const start = Math.floor(Math.random() * 64)
    const path = [start]
    while (path.length <= MOVES_PER_GAME) {
      const options = bishopTargets(path[path.length - 1]).filter(sq => !path.includes(sq))
      if (!options.length) break
      path.push(options[Math.floor(Math.random() * options.length)])
    }
    if (path.length <= MOVES_PER_GAME) continue
    const hearts = new Set(path.slice(1).sort(() => Math.random() - 0.5).slice(0, HEARTS_PER_GAME))
    if (hearts.size < HEARTS_PER_GAME) continue
    return { bishop: start, hearts, movesLeft: MOVES_PER_GAME, collected: 0, over: false, earned: 0 }
  }
}

function startGame() {
  if (!isValentinActive() || (game && !game.over)) return
  if (!spendTicket()) return
  game = generateGame()
  v().games++
  saveAll()
  renderBanner()
}

function moveBishop(sq) {
  if (!game || game.over || !bishopTargets(game.bishop).includes(sq)) return
  const passed = pathSquares(game.bishop, sq)
  game.bishop = sq
  game.movesLeft--
  let got = 0
  for (const s of passed) {
    if (game.hearts.has(s)) {
      game.hearts.delete(s)
      game.collected++
      got++
      const cell = document.querySelector(`.val-cell[data-sq="${s}"]`)
      if (cell) cell.classList.add('gift-taken')
    }
  }
  if (got) { game.earned += addHearts(got); soundCorrect() }

  if (game.collected === HEARTS_PER_GAME) {
    game.earned += addHearts(ALL_HEARTS_BONUS)
    game.over = true
    v().perfect++
    saveAll()
    soundSolved()
    launchConfetti(2500)
  } else if (game.movesLeft === 0) {
    game.over = true
    if (game.collected > 0) soundAchievement()
  }
  if (game.over) { checkAchievements(); renderBanner() }

  const el = document.querySelector('.val-bishop')
  if (el) el.style.transform = `translate(${sqFile(sq) * 100}%, ${(7 - sqRank(sq)) * 100}%)`
  setTimeout(() => {
    const c = $('valContent')
    if (c && activeTab === 'game') c.innerHTML = gameHtml()
    renderHeader()
  }, 280)
}

function boardHtml() {
  const targets = game.over ? [] : bishopTargets(game.bishop)
  let cells = ''
  for (let r = 7; r >= 0; r--) {
    for (let f = 0; f < 8; f++) {
      const sq = r * 8 + f
      const isTarget = targets.includes(sq)
      cells += `<div class="mg-cell val-cell ${(r + f) % 2 === 0 ? 'val-dark' : 'val-light'} ${isTarget ? 'target' : ''}"
        data-sq="${sq}" ${isTarget ? 'data-val="move"' : ''}>${game.hearts.has(sq) ? '<span class="mg-gift val-heart">💖</span>' : ''}</div>`
    }
  }
  const pos = `translate(${sqFile(game.bishop) * 100}%, ${(7 - sqRank(game.bishop)) * 100}%)`
  return `<div class="mg-board val-board">${cells}<span class="mg-knight val-bishop" style="transform:${pos}">♝&#xFE0E;</span></div>`
}

function playButtonHtml(label) {
  refreshTickets()
  if (v().tickets > 0) return `<button class="event-play val-play" data-val="play">${label} <span>(🎟️ 1)</span></button>`
  return `<button class="event-play val-play" disabled>Žiadne lístky · ďalší o ${formatCountdown(msToNextTicket())}</button>`
}

function gameHtml() {
  if (!game) {
    return `
      <div class="mg-intro">
        <div class="mg-intro-art">♝&#xFE0E; 💖 💖 💖</div>
        <h3>Strelec a srdiečka</h3>
        <p>Máš <b>${MOVES_PER_GAME} ťahov strelcom</b>. Strelec chodí šikmo o koľko políčok chce
        a <b>zoberie každé srdiečko, cez ktoré prejde</b>. Pozbieraj všetkých ${HEARTS_PER_GAME}!</p>
        <p>Každé srdiečko = <b>1 💝</b>. Všetkých ${HEARTS_PER_GAME} = bonus <b>+${ALL_HEARTS_BONUS} 💝</b>.
        Všetky sa dajú zobrať vždy — treba len nájsť správnu cestu.</p>
        ${playButtonHtml('▶ Hrať')}
      </div>`
  }
  const status = `
    <div class="mg-status">
      <span>♝ Ťahy: <b>${game.movesLeft}</b> / ${MOVES_PER_GAME}</span>
      <span>💖 Zobraté: <b>${game.collected}</b> / ${HEARTS_PER_GAME}</span>
    </div>`
  if (!game.over) return status + boardHtml()
  const perfect = game.collected === HEARTS_PER_GAME
  const title = perfect ? '💘 Všetky srdiečka!' : game.collected > 0 ? '💝 Koniec hry' : '💔 Žiadne srdiečko'
  const detail = perfect ? `${HEARTS_PER_GAME} 💝 + bonus ${ALL_HEARTS_BONUS} 💝` : `Zobral si ${game.collected} z ${HEARTS_PER_GAME} srdiečok`
  return status + `
    <div class="mg-board-wrap">
      ${boardHtml()}
      <div class="mg-result">
        <div class="mg-result-title">${title}</div>
        <div class="mg-result-gain">+${game.earned} 💝</div>
        <div class="mg-result-detail">${detail}</div>
        ${playButtonHtml('🔄 Hrať znova')}
      </div>
    </div>`
}

// ---------- obchod ----------

function shopHtml() {
  const items = getEventItems(VALENTIN.id)
  return `
    <p class="event-shop-note">Limitované veci sa dajú kúpiť <b>len počas Valentína</b>. Kúpené ti ostanú navždy.</p>
    ${shopMessage ? `<div class="shop-message">${shopMessage}</div>` : ''}
    ${eventPackHtml({ attr: 'data-val="hints"', icon: '💝', price: HINT_HEARTS, balance: v().hearts, pending: pendingBuyId === 'hints', cls: 'val-price' })}
    <div class="shop-grid">
      ${items.map(item => `
        <div class="shop-item rarity-event val-item ${isUsed(item) ? 'is-equipped' : ''}">
          <div class="shop-item-preview">${previewHtml(item)}</div>
          <div class="shop-item-name">${item.name}</div>
          <div class="shop-item-rarity">Limitované</div>
          ${buttonHtml(item)}
        </div>`).join('')}
    </div>`
}

function previewHtml(item) {
  if (item.type === 'board') {
    return `<span class="mg-board-preview">${Array.from({ length: 16 }, (_, i) =>
      `<span class="${(Math.floor(i / 4) + i) % 2 === 0 ? 'val-light' : 'val-dark'}"></span>`).join('')}</span>`
  }
  if (item.type === 'effect') {
    return `<span class="fx-preview"><span class="fx-emoji">${item.emoji}</span>
      <button class="fx-play" data-val="preview" data-id="${item.id}" title="Vyskúšať">▶ Ukážka</button></span>`
  }
  return itemPreviewHtml(item)
}

const isUsed = item => item.type === 'board' ? localStorage.getItem('boardTheme') === item.value : isEquipped(item)

function buttonHtml(item) {
  if (isUsed(item)) return `<button class="shop-btn equipped" disabled>✓ Používaš</button>`
  if (isOwned(item)) return `<button class="shop-btn equip" data-val="use" data-id="${item.id}">Použiť</button>`
  if (v().hearts < item.price) return `<button class="shop-btn locked" disabled>💝 ${item.price}</button>`
  if (pendingBuyId === item.id) return `<button class="shop-btn confirm" data-val="buy" data-id="${item.id}">Kúpiť za ${item.price} 💝?</button>`
  return `<button class="shop-btn price val-price" data-val="buy" data-id="${item.id}">💝 ${item.price}</button>`
}

const HINT_HEARTS = 12 // 💡 balíček za 💝
function buyHintPack() {
  if (!isValentinActive() || v().hearts < HINT_HEARTS) return
  if (pendingBuyId !== 'hints') { pendingBuyId = 'hints'; shopMessage = ''; return }
  pendingBuyId = null
  v().hearts -= HINT_HEARTS
  addHints(EVENT_PACK)
  shopMessage = `💡 +${EVENT_PACK} nápovied!`
  saveAll()
  soundAchievement()
  renderBanner()
}

function buyItem(id) {
  const item = itemById(id)
  if (!item || isOwned(item) || !isValentinActive() || v().hearts < item.price) return
  if (pendingBuyId !== id) { pendingBuyId = id; shopMessage = ''; return }
  v().hearts -= item.price
  state.ownedItems.push(item.id)
  pendingBuyId = null
  shopMessage = '💘 Kúpené: ' + item.name + '!'
  saveAll()
  soundAchievement()
  useItem(id)
  checkAchievements()
  renderBanner()
}

function useItem(id) {
  const item = itemById(id)
  if (!item || !isOwned(item)) return
  if (item.type === 'board') applyBoardTheme(item.value)
  else equipItem(item.id)
}
