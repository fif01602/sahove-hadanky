// 🌟 SEZÓNY — admin spojí viac malých updatov do jednej sezóny (napr. „❄️ Zimná sezóna“).
//  • Keď sezóna začne, všetky jej updaty vyjdu naraz (admin.js zapíše ich čas do releases).
//  • Hráč uvidí uvítacie okno so zoznamom noviniek.
//  • Počas sezóny beží SEZÓNNY PASS: za každú vyriešenú úlohu +1 bod (bez chyby +2),
//    každý stupeň = 15 bodov. Odmeny sa pripíšu samé; posledný stupeň = limitovaná ikona sezóny.
// Sezóny sú v živých dátach (live/hodinky → seasons):
//   { id, name, icon, start, end, updates: [idUpdatu], tiers }
// Postup hráča je v localStorage 'seasons': { id: { pts, got, seen } }.

import { state } from './state.js'
import { releaseName } from './releases.js'
import { grantReward } from './promo.js'
import { itemById, addItem } from './shop.js'
import { showAchievementPopup } from './popup.js'
import { soundAchievement } from './audio.js'
import { launchConfetti } from './confetti.js'

export const PER_TIER = 15
const KEY = 'seasons'
const DEFS = 'seasonDefs' // názov a ikona sezón — aby ikona z passu ostala v profile aj po sezóne

const $ = id => document.getElementById(id)
const msOf = t => new Date(t).getTime()
const load = () => JSON.parse(localStorage.getItem(KEY) || '{}')
const save = v => localStorage.setItem(KEY, JSON.stringify(v))
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

let seasons = []
let tickT = null

export const seasonItemId = s => 'season_' + s.id
const tiersOf = s => Math.max(5, Math.min(50, parseInt(s.tiers, 10) || 20))

function registerItem(def) {
  if (!itemById('season_' + def.id)) {
    addItem({ id: 'season_' + def.id, type: 'icon', name: def.name, value: def.icon || '🌟', price: null, currency: 'coins', rarity: 'event', event: 'season' })
  }
}
const registerCached = () => JSON.parse(localStorage.getItem(DEFS) || '[]').forEach(registerItem)

// Odmena za stupeň t (1 … posledný)
export function tierReward(s, t) {
  const n = tiersOf(s)
  if (t === n) return { diamonds: 25, items: [seasonItemId(s)] }
  if (t % 10 === 0) return { diamonds: 15, freezers: 1 }
  if (t % 5 === 0) return { diamonds: 8 }
  return { coins: 20 + 2 * t }
}

const rewardIcon = (s, r) => r.items ? s.icon || '🌟' : r.freezers ? '❄️' : r.diamonds ? '💎' : '🪙'
const rewardText = (s, r) => r.items ? `${s.icon || '🌟'} ikona + 💎 ${r.diamonds}` : [r.coins && `🪙 ${r.coins}`, r.diamonds && `💎 ${r.diamonds}`, r.freezers && `❄️ ${r.freezers}`].filter(Boolean).join(' + ')

export function activeSeason(now = Date.now()) {
  return seasons.find(s => now >= msOf(s.start) && now < msOf(s.end)) || null
}

const mine = s => load()[s.id] || { pts: 0, got: 0, seen: false }
function update(s, fn) {
  const all = load()
  const m = all[s.id] || { pts: 0, got: 0, seen: false }
  fn(m)
  all[s.id] = m
  save(all)
  return m
}
export const seasonTier = s => Math.min(tiersOf(s), Math.floor(mine(s).pts / PER_TIER))

// Volá happy-hour.js po každej zmene živých dát.
export function setSeasons(list) {
  registerCached()
  seasons = (list || []).filter(s => s && s.id && s.start && s.end)
  const defs = JSON.parse(localStorage.getItem(DEFS) || '[]')
  seasons.forEach(s => {
    registerItem(s)
    if (!defs.some(d => d.id === s.id)) defs.push({ id: s.id, name: s.name, icon: s.icon })
  })
  localStorage.setItem(DEFS, JSON.stringify(defs.slice(-30)))
  tick()
  clearInterval(tickT)
  if (seasons.length) tickT = setInterval(tick, 30000)
}

// Volá live-quests.js po každej vyriešenej úlohe.
export function seasonSolve({ clean = false } = {}) {
  const s = activeSeason()
  if (!s) return
  update(s, m => { m.pts += clean ? 2 : 1 })
  claim(s)
  render()
}

function claim(s) {
  const reach = seasonTier(s)
  const m = mine(s)
  if (reach <= m.got) return
  const got = []
  for (let t = m.got + 1; t <= reach; t++) got.push(...grantReward(tierReward(s, t), id => (itemById(id) || { name: id }).name))
  update(s, x => { x.got = reach })
  soundAchievement()
  if (reach === tiersOf(s)) launchConfetti()
  showAchievementPopup({ title: `${s.icon || '🌟'} Sezónny pass — stupeň ${reach}!`, label: `🎟️ ${s.name}`, desc: got.join(' · ') || 'Všetko z odmeny už máš' })
}

function tick() {
  const s = activeSeason()
  updateButton(s)
  if (!s) return
  claim(s)
  if (!mine(s).seen && !document.querySelector('.mx-modal.open')) {
    update(s, m => { m.seen = true })
    openSeason('welcome')
  }
}

// ---------- okno ----------

let view = 'pass'

function fmtDate(t) {
  const d = new Date(t)
  return `${d.getDate()}. ${d.getMonth() + 1}. ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
function leftText(s) {
  const ms = msOf(s.end) - Date.now(), d = Math.floor(ms / 86400000), h = Math.floor(ms % 86400000 / 3600000)
  return d ? `${d} d ${h} h` : `${h} h ${Math.floor(ms % 3600000 / 60000)} min`
}

function welcomeHtml(s) {
  const ups = (s.updates || []).map(id => `<li>${esc(releaseName(id))}</li>`).join('')
  return `
    <div class="ss-hero">${esc(s.icon || '🌟')}</div>
    <h2 class="ss-title">${esc(s.name)} je tu!</h2>
    ${ups ? `<div class="quest-group-label">🆕 Novinky v sezóne</div><ul class="ss-news">${ups}</ul>` : ''}
    <div class="quest-group-label">🎟️ Sezónny pass</div>
    <p class="ss-intro">Rieš úlohy a zbieraj body: <b>+1</b> za úlohu, <b>+2</b> bez chyby. ${tiersOf(s)} stupňov s odmenami — na konci limitovaná ikona <b>${esc(s.icon || '🌟')} ${esc(s.name)}</b>!</p>
    <p class="ss-intro">Sezóna končí <b>${fmtDate(s.end)}</b>.</p>
    <button class="mx-primary ss-go" data-ss="pass">🎟️ Otvoriť pass</button>`
}

function passHtml(s) {
  const m = mine(s), n = tiersOf(s), tier = seasonTier(s)
  const inTier = tier >= n ? PER_TIER : m.pts - tier * PER_TIER
  const cells = Array.from({ length: n }, (_, i) => {
    const t = i + 1, r = tierReward(s, t), done = t <= m.got
    return `<div class="ss-tier ${done ? 'on' : t === tier + 1 ? 'next' : ''} ${t === n ? 'last' : ''}" title="${esc(rewardText(s, r))}">
      <small>${t}</small><span>${done ? '✅' : rewardIcon(s, r)}</span><b>${esc(rewardText(s, r))}</b></div>`
  }).join('')
  return `
    <div class="ss-top"><span class="ss-big">${esc(s.icon || '🌟')}</span><div><b>${esc(s.name)}</b><br><small>⏳ ešte ${leftText(s)}</small></div></div>
    <div class="ss-level">Stupeň <b>${tier}</b> / ${n} · ⭐ ${m.pts} bodov</div>
    <div class="ss-bar"><div style="width:${inTier / PER_TIER * 100}%"></div><span>${tier >= n ? '🏆 Pass dokončený!' : `${inTier} / ${PER_TIER} do stupňa ${tier + 1}`}</span></div>
    <p class="ss-small">+1 bod za vyriešenú úlohu, +2 bez chyby. Odmeny sa pripíšu samé.</p>
    <div class="ss-grid">${cells}</div>
    ${(s.updates || []).length ? `<button class="ss-link" data-ss="welcome">🆕 Novinky v sezóne</button>` : ''}`
}

function render() {
  const el = $('seasonModal')
  updateButton(activeSeason())
  if (!el || !el.classList.contains('open')) return
  const s = activeSeason()
  if (!s) { closeSeason(); return }
  el.innerHTML = `<div class="ss-head"><h2>🌟 Sezóna</h2><button class="ss-close" data-ss="close" title="Zavrieť">✕</button></div>
    ${view === 'welcome' ? welcomeHtml(s) : passHtml(s)}`
}

function updateButton(s) {
  const b = $('seasonBtn')
  if (!b) return
  b.style.display = s ? '' : 'none'
  if (s) b.textContent = `${s.icon || '🌟'} ${s.name} · ${seasonTier(s)}/${tiersOf(s)}`
}

export function openSeason(v) {
  if (!activeSeason()) return
  ;['gamesMenuPanel', 'gamesMenuBackdrop'].forEach(id => { const n = $(id); if (n) n.classList.remove('open') })
  view = v === 'welcome' ? 'welcome' : 'pass'
  $('seasonModal').classList.add('open')
  $('seasonBackdrop').classList.add('open')
  render()
}

export function closeSeason() {
  $('seasonModal').classList.remove('open')
  $('seasonBackdrop').classList.remove('open')
}

export function initSeason() {
  registerCached()
  const modal = $('seasonModal')
  modal.addEventListener('click', e => {
    const b = e.target.closest('[data-ss]')
    if (!b) return
    if (b.dataset.ss === 'close') return closeSeason()
    view = b.dataset.ss
    render()
  })
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modal.classList.contains('open')) closeSeason()
  })
}
