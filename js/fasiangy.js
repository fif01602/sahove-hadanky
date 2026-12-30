// 🎭 FAŠIANGY — mini event podľa dátumu (5. 2. 2027 20:00 → 9. 2. 2027 23:59:59)
//  • 🎭 masky: +1 za každú vyriešenú úlohu, +1 navyše bez chyby a nápovedy.
//    Najviac 40 🎭 za deň (šťastná hodinka s eventovým bonusom násobí).
//  • 🍩 Šiškový utorok (9. 2. = fašiangový utorok): všetky masky 2× a limit 80.
//  • Karnevalový obchod za 🎭 — limitované veci, kúpené ostanú navždy.
// Lokálne sa dá vyskúšať pred začiatkom cez ?fasiangy=1 (?fasiangy=0 vypne).
// Stav v localStorage 'fasiangy': { masks, earned, day, today }

import { state, saveAll } from './state.js'
import { getTodayString } from './utils.js'
import { soundAchievement } from './audio.js'
import { getEventItems, itemById, isOwned, itemPreviewHtml, isEquipped, equipItem } from './shop.js'
import { applyBoardTheme } from './board-theme.js'
import { checkAchievements } from './achievements.js'
import { happyMult, times } from './happy-hour.js'
import { addHints, eventPackHtml, EVENT_PACK } from './hints.js'

export const FASIANGY = {
  id: 'fasiangy2027',
  name: '🎭 Fašiangy',
  start: '2027-02-05T20:00:00',
  end: '2027-02-10T00:00:00', // posledná sekunda = 9. 2. 23:59:59
}
const DONUT_DAY = '2027-02-09T00:00:00' // 🍩 šiškový (fašiangový) utorok
const DAILY_CAP = 40

const $ = id => document.getElementById(id)
const ms = t => new Date(t).getTime()
const load = () => ({ masks: 0, earned: 0, day: '', today: 0, ...JSON.parse(localStorage.getItem('fasiangy') || '{}') })
const save = v => localStorage.setItem('fasiangy', JSON.stringify(v))

let tab = 'shop'
let pendingBuyId = null
let shopMessage = ''

const isLocal = () => location.hostname === 'localhost' || location.hostname === '127.0.0.1'
function isPreview() {
  if (!isLocal()) return false
  const p = new URLSearchParams(location.search).get('fasiangy')
  if (p === '1') localStorage.setItem('fasiangyPreview', '1')
  if (p === '0') localStorage.removeItem('fasiangyPreview')
  return localStorage.getItem('fasiangyPreview') === '1'
}

export function isFasiangyActive() {
  const now = Date.now()
  return (now >= ms(FASIANGY.start) || isPreview()) && now < ms(FASIANGY.end)
}
const isDonutDay = () => Date.now() >= ms(DONUT_DAY) && Date.now() < ms(FASIANGY.end)
const cap = () => isDonutDay() ? DAILY_CAP * 2 : DAILY_CAP

function timeLeftLabel() {
  const h = Math.max(1, Math.ceil((ms(FASIANGY.end) - Date.now()) / 3600000))
  if (h <= 24) return h === 1 ? 'posledná hodina!' : `ešte ${h} h`
  const d = Math.ceil(h / 24)
  return d >= 2 && d <= 4 ? `ešte ${d} dni` : `ešte ${d} dní`
}

// Volá live-quests.js po každej vyriešenej úlohe.
export function fasiangySolve({ clean = false } = {}) {
  if (!isFasiangyActive()) return
  const v = load(), today = getTodayString()
  if (v.day !== today) { v.day = today; v.today = 0 }
  let n = (clean ? 2 : 1) * (isDonutDay() ? 2 : 1)
  n = Math.min(times(n, happyMult('event')), cap() - v.today)
  if (n <= 0) return
  v.today += n
  v.masks += n
  v.earned += n
  save(v)
  renderBanner()
}

// Darček zo šťastnej hodinky (happy-hour.js) — bez limitu.
export function addMasks(n) {
  const v = load()
  v.masks += n
  v.earned += n
  save(v)
  renderBanner()
}

// ---------- banner + okno ----------

function renderBanner() {
  const b = $('fasBanner')
  if (!b) return
  if (!isFasiangyActive()) {
    b.hidden = true
    if ($('fasModal').classList.contains('open')) closeFasiangy()
    return
  }
  b.hidden = false
  b.innerHTML = `<span class="fas-title">${FASIANGY.name}${isDonutDay() ? ' · 🍩 Šiškový utorok 2×' : ''}</span>
    <span class="fas-info">🎭 ${load().masks} · ${timeLeftLabel()}</span>`
}

export function openFasiangy() {
  if (!isFasiangyActive()) return
  pendingBuyId = null
  shopMessage = ''
  $('fasModal').classList.add('open')
  $('fasBackdrop').classList.add('open')
  renderModal()
}

export function closeFasiangy() {
  $('fasModal').classList.remove('open')
  $('fasBackdrop').classList.remove('open')
  renderBanner()
}

function renderModal() {
  const v = load()
  const today = v.day === getTodayString() ? v.today : 0
  $('fasModal').innerHTML = `
    <div class="event-head">
      <div>
        <div class="event-title">${FASIANGY.name}</div>
        <div class="event-subtitle">Do 9. 2. 2027 23:59 · ${timeLeftLabel()}</div>
      </div>
      <span class="event-gifts fas-masks">🎭 ${v.masks}</span>
      <button class="event-close" data-fas="close" title="Zavrieť">✕</button>
    </div>
    ${isDonutDay() ? '<div class="fas-donut">🍩 Dnes je <b>šiškový utorok</b> — všetky masky 2×!</div>' : ''}
    <div class="fas-cap">Dnes z úloh: <b>${today}</b> / ${cap()} 🎭
      <span class="fas-cap-bar"><span style="width:${Math.round(today / cap() * 100)}%"></span></span></div>
    <div class="event-tabs">
      <button class="event-tab ${tab === 'shop' ? 'active' : ''}" data-fas="tab" data-tab="shop">🛍 Karnevalový obchod</button>
      <button class="event-tab ${tab === 'help' ? 'active' : ''}" data-fas="tab" data-tab="help">🎭 Ako získať</button>
    </div>
    <div>${tab === 'shop' ? shopHtml(v) : helpHtml()}</div>`
}

function helpHtml() {
  return `
    <div class="val-help">
      <h3>Ako získať masky 🎭</h3>
      <ul>
        <li>🧩 Každá vyriešená úloha (aj Rush, tréning, denná) — <b>+1 🎭</b></li>
        <li>✨ Bez chyby a nápovedy — <b>+1 🎭 navyše</b></li>
        <li>🍩 V <b>šiškový utorok 9. 2.</b> sú všetky masky <b>2×</b></li>
      </ul>
      <p>Za deň môžeš z úloh získať najviac <b>${DAILY_CAP} 🎭</b> (v utorok ${DAILY_CAP * 2}).</p>
      <p class="val-help-note">Masky miň v 🛍 obchode — po Fašiangoch sa už kupovať nedá.</p>
    </div>`
}

function shopHtml(v) {
  return `
    <p class="event-shop-note">Limitované veci sa dajú kúpiť <b>len počas Fašiangov</b>. Kúpené ti ostanú navždy.</p>
    ${shopMessage ? `<div class="shop-message">${shopMessage}</div>` : ''}
    ${eventPackHtml({ attr: 'data-fas="hints"', icon: '🎭', price: HINT_MASKS, balance: v.masks, pending: pendingBuyId === 'hints', cls: 'fas-price' })}
    <div class="shop-grid">
      ${getEventItems(FASIANGY.id).map(item => `
        <div class="shop-item rarity-event fas-item ${isUsed(item) ? 'is-equipped' : ''}">
          <div class="shop-item-preview">${previewHtml(item)}</div>
          <div class="shop-item-name">${item.name}</div>
          <div class="shop-item-rarity">Limitované</div>
          ${buttonHtml(item, v)}
        </div>`).join('')}
    </div>`
}

function previewHtml(item) {
  if (item.type === 'board') {
    return `<span class="mg-board-preview">${Array.from({ length: 16 }, (_, i) =>
      `<span class="${(Math.floor(i / 4) + i) % 2 === 0 ? 'fas-light' : 'fas-dark'}"></span>`).join('')}</span>`
  }
  return itemPreviewHtml(item)
}

const isUsed = item => item.type === 'board' ? localStorage.getItem('boardTheme') === item.value : isEquipped(item)

function buttonHtml(item, v) {
  if (isUsed(item)) return `<button class="shop-btn equipped" disabled>✓ Používaš</button>`
  if (isOwned(item)) return `<button class="shop-btn equip" data-fas="use" data-id="${item.id}">Použiť</button>`
  if (v.masks < item.price) return `<button class="shop-btn locked" disabled>🎭 ${item.price}</button>`
  if (pendingBuyId === item.id) return `<button class="shop-btn confirm" data-fas="buy" data-id="${item.id}">Kúpiť za ${item.price} 🎭?</button>`
  return `<button class="shop-btn price fas-price" data-fas="buy" data-id="${item.id}">🎭 ${item.price}</button>`
}

const HINT_MASKS = 12 // 💡 balíček za 🎭
function buyHintPack() {
  const v = load()
  if (!isFasiangyActive() || v.masks < HINT_MASKS) return
  if (pendingBuyId !== 'hints') { pendingBuyId = 'hints'; shopMessage = ''; return }
  pendingBuyId = null
  v.masks -= HINT_MASKS
  save(v)
  addHints(EVENT_PACK)
  shopMessage = `💡 +${EVENT_PACK} nápovied!`
  soundAchievement()
  renderBanner()
}

function buyItem(id) {
  const item = itemById(id), v = load()
  if (!item || isOwned(item) || !isFasiangyActive() || v.masks < item.price) return
  if (pendingBuyId !== id) { pendingBuyId = id; shopMessage = ''; return }
  v.masks -= item.price
  save(v)
  state.ownedItems.push(item.id)
  pendingBuyId = null
  shopMessage = '🎭 Kúpené: ' + item.name + '!'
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

export function initFasiangy() {
  const m = $('fasModal')
  m.addEventListener('click', e => {
    const el = e.target.closest('[data-fas]')
    if (!el) return
    const a = el.dataset.fas
    if (a === 'close') return closeFasiangy()
    if (a === 'tab') { tab = el.dataset.tab; pendingBuyId = null; shopMessage = '' }
    else if (a === 'buy') buyItem(el.dataset.id)
    else if (a === 'hints') buyHintPack()
    else if (a === 'use') useItem(el.dataset.id)
    renderModal()
  })
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && m.classList.contains('open')) closeFasiangy() })
  renderBanner()
  setInterval(renderBanner, 30 * 1000) // sám sa ukáže na začiatku a skryje na konci
}
