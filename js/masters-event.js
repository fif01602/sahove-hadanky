// EVENT „MAJSTRI ŠACHU“ (6. 1. 2027 20:00 – 16. 2. 2027 20:00) — spúšťa sa spolu
// s Exploring Masters. Hlavná vec je PASS: 100 úrovní po 4 ⭐, bezplatná linka
// pre každého a prémiová za 100 💎. ⭐ sa získavajú za partie majstrov, dennú
// výzvu, puzzle týždňa a eventové úlohy. Eventová mena: 🏆 trofeje (z passu
// a z mini výmenníka, ktorý sa odomkne po 100. úrovni: 10 ⭐ = 1 🏆).
//
// Náhľad lokálne: localhost:53219/index.html?masters=1 (rovnaký ako Exploring Masters)

import { state, saveAll } from './state.js'
import { getTodayString, getWeekStartString, seededRandom } from './utils.js'
import { addCoins, addDiamonds, exchangeBalances } from './coins.js'
import { soundAchievement, soundCorrect } from './audio.js'
import { launchConfetti } from './confetti.js'
import { showAchievementPopup } from './popup.js'
import { checkAchievements } from './achievements.js'
import { getEventItems, itemById, isOwned, avatarHtml, nameHtml, renderProfile, CURRENCY_ICON } from './shop.js'
import { applyBoardTheme } from './board-theme.js'
import { happyMult, times } from './happy-hour.js'
import { WEEKLY_GAMES } from './weekly-games-data.js'
import { startWeeklyGame } from './masters.js'
import { buyBoost, boostLeft, fmtBoost, BOOST_TROPHIES, BOOST_MS } from './coin-boost.js'
import { addHints, eventPackHtml, EVENT_PACK } from './hints.js'

export const MASTERS_EVENT = {
  name: '🏛 Majstri šachu',
  start: '2027-01-06T20:00:00',
  end: '2027-02-16T20:00:00',
}

const STARS_PER_LEVEL = 4  // 100 úrovní × 4 = 400 ⭐
const MAX_LEVEL = 100
const PREMIUM_PRICE = 100     // 💎
const STARS_PER_TROPHY = 10   // mini výmenník
const DAILY_TASK_STARS = 1
const DAILY_TASKS = 3
const WEEKLY_TASK_STARS = 5

// Eventové úlohy — typy zodpovedajú udalostiam z quests.js (updateQuestProgress)
// plus vlastné: master_game (dohraná partia majstra), boss_solved (puzzle týždňa)
const DAILY_POOL = [
  { id: 'd_solve5',   label: '🧩 Vyrieš 5 puzzle',               type: 'solve',            target: 5 },
  { id: 'd_nohint3',  label: '🎯 Vyrieš 3 puzzle bez nápovedy',  type: 'solve_no_hint',    target: 3 },
  { id: 'd_daily',    label: '📅 Splň dnešnú dennú výzvu',       type: 'daily_completed',  target: 1 },
  { id: 'd_rush5',    label: '⚡ Vyrieš 5 puzzle v Rushi',        type: 'rush_solve',       target: 5 },
  { id: 'd_master',   label: '♟ Dohraj partiu majstra',          type: 'master_game',      target: 1 },
  { id: 'd_mate2',    label: '💀 Vyrieš 2 matové puzzle',         type: 'solve_theme_mate', target: 2 },
  { id: 'd_fast2',    label: '⚡ Vyrieš 2 puzzle pod 15 sekúnd',  type: 'solve_fast',       target: 2 },
]
const WEEKLY_POOL = [
  { id: 'w_solve40',  label: '🧩 Vyrieš 40 puzzle',              type: 'solve',            target: 40 },
  { id: 'w_nohint20', label: '🎯 Vyrieš 20 puzzle bez nápovedy', type: 'solve_no_hint',    target: 20 },
  { id: 'w_daily5',   label: '📅 Splň dennú výzvu 5-krát',       type: 'daily_completed',  target: 5 },
  { id: 'w_rush30',   label: '⚡ Vyrieš 30 puzzle v Rushi',       type: 'rush_solve',       target: 30 },
  { id: 'w_masters4', label: '♟ Dohraj 4 partie majstrov',       type: 'master_game',      target: 4 },
  { id: 'w_mate10',   label: '💀 Vyrieš 10 matových puzzle',      type: 'solve_theme_mate', target: 10 },
  { id: 'w_boss',     label: '👑 Poraz puzzle týždňa',            type: 'boss_solved',      target: 1 },
]
const ALL_TASKS = [...DAILY_POOL, ...WEEKLY_POOL]

const WEEKLY_GAME_TROPHIES = 2      // bonus za prvé dohranie partie týždňa
const FIRST_EVENT_WEEK = '2027-01-04' // pondelok týždňa, v ktorom event začína

let activeTab = 'pass'
let pendingBuyId = null
let message = ''

// ---------- čas eventu ----------

function isPreview() {
  return localStorage.getItem('mastersPreview') === '1'
}

export function isMastersEventActive() {
  const now = Date.now()
  const started = now >= new Date(MASTERS_EVENT.start).getTime() || isPreview()
  return started && now <= new Date(MASTERS_EVENT.end).getTime()
}

function daysLeftLabel() {
  const ms = new Date(MASTERS_EVENT.end).getTime() - Date.now()
  const n = Math.max(1, Math.ceil(ms / 86400000))
  if (n === 1) return 'posledný deň!'
  if (n >= 2 && n <= 4) return 'ešte ' + n + ' dni'
  return 'ešte ' + n + ' dní'
}

// ---------- pass ----------

export const passLevel = () => Math.min(MAX_LEVEL, Math.floor(state.passStars / STARS_PER_LEVEL))

function freeReward(n) {
  if (n === MAX_LEVEL) return { icon: 'icon_trophy' }
  if (n % 10 === 0) return { diamonds: 3 }
  if (n % 5 === 0) return { trophies: 2 }
  if (n % 10 === 3) return { hints: 2 } // 💡
  return { coins: 10 + Math.floor((n - 1) / 10) * 5 }
}

function premiumReward(n) {
  if (n === MAX_LEVEL) return { title: 'pass_master' }
  if (n % 10 === 0) return { diamonds: 5 }
  if (n % 5 === 0) return { trophies: 3 }
  return { trophies: 1 }
}

function rewardLabel(r) {
  if (r.icon) return itemById(r.icon).value + ' ' + itemById(r.icon).name
  if (r.title) return '🌈 titul „Majster“'
  if (r.coins) return r.coins + ' 🪙'
  if (r.diamonds) return r.diamonds + ' 💎'
  if (r.hints) return r.hints + ' 💡'
  return r.trophies + ' 🏆'
}

function grant(r) {
  if (r.coins) addCoins(r.coins)
  if (r.diamonds) addDiamonds(r.diamonds)
  if (r.trophies) state.trophies += r.trophies
  if (r.hints) addHints(r.hints)
  if (r.icon && !state.ownedItems.includes(r.icon)) {
    state.ownedItems.push(r.icon)
    renderProfile()
  }
  // r.title: titul „Majster“ odomkne achievement pass_master (checkAchievements nižšie)
}

// Pripíše odmeny za všetky dosiahnuté a ešte nepripísané úrovne
function claimPassRewards() {
  const level = passLevel()
  const got = []
  while (state.passFreeClaimed < level) {
    state.passFreeClaimed++
    const r = freeReward(state.passFreeClaimed)
    grant(r)
    got.push(rewardLabel(r))
  }
  if (state.passPremium) {
    while (state.passPremiumClaimed < level) {
      state.passPremiumClaimed++
      const r = premiumReward(state.passPremiumClaimed)
      grant(r)
      got.push(rewardLabel(r))
    }
  }
  saveAll()
  checkAchievements()
  return got
}

// Volajú iné moduly (partie majstrov, denná výzva, puzzle týždňa, úlohy)
export function addPassStars(amount, source, noBonus = false) {
  if (!isMastersEventActive() || amount <= 0) return
  if (!noBonus) amount = times(amount, happyMult('event')) // 🎉 šťastná hodinka
  const before = passLevel()
  state.passStars += amount
  const got = claimPassRewards()
  const after = passLevel()
  renderBanner()
  if (after > before) {
    soundAchievement()
    if (after === MAX_LEVEL) launchConfetti(4000)
    showAchievementPopup({
      title: '🎖 Pass · úroveň ' + after,
      label: '⭐ +' + amount + ' · ' + source,
      desc: 'Odmeny: ' + got.join(', '),
    })
  } else {
    showAchievementPopup({
      title: '🎖 Pass',
      label: '⭐ +' + amount + ' · ' + source,
      desc: (state.passStars % STARS_PER_LEVEL) + ' / ' + STARS_PER_LEVEL + ' ⭐ do ďalšej úrovne',
    })
  }
  if (document.getElementById('mEventModal').classList.contains('open')) renderModal()
}

// Denná výzva dá ⭐ len raz za deň (+1, bezchybná +2)
export function passDailyChallenge(perfect) {
  if (state.passDailyCreditDate === getTodayString()) return
  state.passDailyCreditDate = getTodayString()
  addPassStars(perfect ? 2 : 1, perfect ? 'Bezchybná denná výzva' : 'Denná výzva')
}

function buyPremium() {
  if (state.passPremium || state.diamonds < PREMIUM_PRICE || !isMastersEventActive()) return
  exchangeBalances(0, -PREMIUM_PRICE)
  state.passPremium = true
  const got = claimPassRewards() // spätne pripíše prémiové odmeny dosiahnutých úrovní
  soundAchievement()
  launchConfetti(2500)
  message = '👑 Prémiový pass odomknutý!' + (got.length ? ' Pripísané: ' + got.join(', ') : '')
}

// ---------- partia týždňa ----------

function parseDate(str) {
  const [y, m, d] = str.split('-').map(Number)
  return new Date(y, m - 1, d)
}

// Každý týždeň (od pondelka) iná slávna partia; pred začiatkom (náhľad) prvá
export function currentWeeklyGame() {
  const weeks = Math.round((parseDate(getWeekStartString()) - parseDate(FIRST_EVENT_WEEK)) / (7 * 86400000))
  return WEEKLY_GAMES[Math.max(0, Math.min(WEEKLY_GAMES.length - 1, weeks))]
}

// Volá masters.js po dohraní partie týždňa
export function weeklyGameFinished(id, firstTime, newStars) {
  if (!isMastersEventActive()) return
  if (firstTime) {
    state.trophies += WEEKLY_GAME_TROPHIES
    saveAll()
    renderBanner()
  }
  if (newStars) addPassStars(newStars, 'Partia týždňa' + (firstTime ? ' · +' + WEEKLY_GAME_TROPHIES + ' 🏆' : ''))
  else if (firstTime) showAchievementPopup({ title: '♟ Partia týždňa', label: '+' + WEEKLY_GAME_TROPHIES + ' 🏆', desc: 'Bonus za prvé dohranie' })
}

function weeklyGameHtml() {
  const g = currentWeeklyGame()
  if (!g) return ''
  const p = state.mastersProgress[g.id] || { stars: 0, completed: false }
  const stars = '⭐'.repeat(p.stars) + '<span class="ms-star-empty">' + '☆'.repeat(3 - p.stars) + '</span>'
  return `
    <div class="mev-task-head">♟ Partia týždňa</div>
    <div class="mev-weekly">
      <div class="mev-weekly-top"><b>${g.title}</b><span>${stars}</span></div>
      <div class="mev-weekly-sub">${g.white} – ${g.black} · ${g.result} · hráš za ${g.master === 'w' ? 'bielych' : 'čiernych'}</div>
      <p>${g.intro}</p>
      <div class="mev-weekly-foot">
        <span>⭐ za hviezdičky do passu${p.completed ? '' : ' · prvé dohranie +' + WEEKLY_GAME_TROPHIES + ' 🏆'}</span>
        <button data-mev="weekly" data-id="${g.id}">${p.completed ? '🔄 Hrať znova' : '▶ Hrať'}</button>
      </div>
    </div>`
}

// ---------- eventové úlohy (3 denné + 1 týždenná) ----------

function pick(pool, seed, count) {
  const rng = seededRandom(seed)
  return [...pool].sort(() => rng() - 0.5).slice(0, count).map(t => ({ id: t.id, progress: 0, done: false }))
}

function syncTasks() {
  const today = getTodayString()
  const week = getWeekStartString()
  let changed = false
  if (state.eventDailyDate !== today) {
    state.eventDailyDate = today
    state.eventDailyTasks = pick(DAILY_POOL, parseInt(today.replace(/-/g, '')) + 2027, DAILY_TASKS)
    changed = true
  }
  // staré uložené úlohy (pred zmenou na denné/týždenné) zahodíme
  if (state.eventTasksWeek !== week || state.eventTasks.length !== 1 || !WEEKLY_POOL.some(d => d.id === state.eventTasks[0].id)) {
    state.eventTasksWeek = week
    state.eventTasks = pick(WEEKLY_POOL, parseInt(week.replace(/-/g, '')) + 2027, 1)
    changed = true
  }
  if (changed) saveAll()
}

// Volá quests.js (a masters.js / boss.js) pri každej udalosti
export function trackEventTask(type, amount = 1) {
  if (!isMastersEventActive()) return
  syncTasks()
  const groups = [[state.eventDailyTasks, DAILY_TASK_STARS], [state.eventTasks, WEEKLY_TASK_STARS]]
  groups.forEach(([tasks, stars]) => tasks.forEach(t => {
    const def = ALL_TASKS.find(d => d.id === t.id)
    if (!def || t.done || def.type !== type) return
    t.progress = Math.min(def.target, t.progress + amount)
    if (t.progress >= def.target) {
      t.done = true
      saveAll()
      addPassStars(stars, 'Úloha: ' + def.label.replace(/^\S+\s/, ''))
    }
  }))
  saveAll()
}

// ---------- obchod a výmenník ----------

function buyItem(id) {
  const item = itemById(id)
  if (!item || isOwned(item) || !isMastersEventActive() || state.trophies < item.price) return
  if (pendingBuyId !== id) {
    pendingBuyId = id
    return
  }
  state.trophies -= item.price
  state.ownedItems.push(id)
  pendingBuyId = null
  message = '🎉 Kúpené: ' + item.name + '!'
  saveAll()
  soundAchievement()
  useItem(id)
}

const HINT_TROPHIES = 3
function buyHintPack() {
  if (!isMastersEventActive() || state.trophies < HINT_TROPHIES) return
  if (pendingBuyId !== 'hints') { pendingBuyId = 'hints'; return }
  pendingBuyId = null
  state.trophies -= HINT_TROPHIES
  addHints(EVENT_PACK)
  message = `💡 +${EVENT_PACK} nápovied!`
  saveAll()
  soundAchievement()
  renderBanner()
}

// ⚡ mini bonus: 2× mince na 15 min za 🏆 (ďalší nákup predĺži)
function buyCoinBoost() {
  if (!isMastersEventActive() || state.trophies < BOOST_TROPHIES) return
  if (pendingBuyId !== 'boost') { pendingBuyId = 'boost'; return }
  pendingBuyId = null
  if (buyBoost('trophies', BOOST_TROPHIES)) {
    message = `⚡ 2× mince beží ešte ${fmtBoost(boostLeft())}!`
    soundAchievement()
    renderBanner()
  }
}

function useItem(id) {
  const item = itemById(id)
  if (!item || !isOwned(item)) return
  if (item.type === 'board') applyBoardTheme(item.value)
  else {
    const key = { icon: 'equippedIcon', frame: 'equippedFrame', name: 'equippedNameStyle' }[item.type]
    state[key] = id
    saveAll()
    renderProfile()
  }
}

const tradableStars = () => Math.max(0, state.passStars - MAX_LEVEL * STARS_PER_LEVEL - state.passStarsTraded)

function trade(count) {
  if (passLevel() < MAX_LEVEL) return
  const n = Math.min(count, Math.floor(tradableStars() / STARS_PER_TROPHY))
  if (n <= 0) return
  state.passStarsTraded += n * STARS_PER_TROPHY
  state.trophies += n
  saveAll()
  soundCorrect()
  message = '⇄ Vymenené: ' + n * STARS_PER_TROPHY + ' ⭐ → ' + n + ' 🏆'
}

// ---------- banner + okno ----------

export function initMastersEvent() {
  const modal = document.getElementById('mEventModal')
  modal.addEventListener('click', e => {
    const el = e.target.closest('[data-mev]')
    if (!el) return
    const a = el.dataset.mev
    if (a === 'close') { closeMastersEvent(); return }
    if (a === 'weekly') { closeMastersEvent(); startWeeklyGame(el.dataset.id); return }
    message = ''
    if (a === 'tab') { activeTab = el.dataset.tab; pendingBuyId = null }
    else if (a === 'premium') buyPremium()
    else if (a === 'buy') buyItem(el.dataset.id)
    else if (a === 'boost') buyCoinBoost()
    else if (a === 'hints') buyHintPack()
    else if (a === 'use') useItem(el.dataset.id)
    else if (a === 'trade') trade(parseInt(el.dataset.n, 10))
    renderModal()
  })
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modal.classList.contains('open')) closeMastersEvent()
  })
  renderBanner()
  setInterval(renderBanner, 60 * 1000)
}

function renderBanner() {
  const el = document.getElementById('mEventBanner')
  if (!el) return
  if (!isMastersEventActive()) { el.hidden = true; return }
  el.hidden = false
  const level = passLevel()
  el.innerHTML = `
    <span class="mev-banner-title">${MASTERS_EVENT.name}</span>
    <span class="mev-banner-info">🎖 Pass ${level}/${MAX_LEVEL} · ⭐ ${state.passStars} · 🏆 ${state.trophies} · ${daysLeftLabel()}</span>`
}

export function openMastersEvent() {
  if (!isMastersEventActive()) return
  syncTasks()
  pendingBuyId = null
  message = ''
  document.getElementById('mEventModal').classList.add('open')
  document.getElementById('mEventBackdrop').classList.add('open')
  renderModal()
}

export function closeMastersEvent() {
  document.getElementById('mEventModal').classList.remove('open')
  document.getElementById('mEventBackdrop').classList.remove('open')
  renderBanner()
}

const TABS = [
  { id: 'pass', label: '🎖 Pass' },
  { id: 'tasks', label: '📋 Úlohy' },
  { id: 'shop', label: '🛍 Obchod' },
  { id: 'trade', label: '⇄ Výmenník' },
]

function renderModal() {
  const level = passLevel()
  const inLevel = level >= MAX_LEVEL ? STARS_PER_LEVEL : state.passStars % STARS_PER_LEVEL
  document.getElementById('mEventModal').innerHTML = `
    <div class="mev-head">
      <div>
        <div class="mev-title">${MASTERS_EVENT.name}</div>
        <div class="mev-sub">Do 16. 2. 2027 20:00 · ${daysLeftLabel()}</div>
      </div>
      <span class="mev-pill">⭐ ${state.passStars}</span>
      <span class="mev-pill">🏆 ${state.trophies}</span>
      <button class="mev-close" data-mev="close">✕</button>
    </div>
    <div class="mev-level">
      <span class="mev-level-num">Úroveň <b>${level}</b> / ${MAX_LEVEL}</span>
      <span class="mev-level-bar"><span style="width:${(inLevel / STARS_PER_LEVEL) * 100}%"></span></span>
      <span class="mev-level-next">${level >= MAX_LEVEL ? '✅ Pass dokončený!' : inLevel + ' / ' + STARS_PER_LEVEL + ' ⭐'}</span>
    </div>
    <div class="mev-tabs">${TABS.map(t =>
      `<button class="mev-tab ${t.id === activeTab ? 'active' : ''}" data-mev="tab" data-tab="${t.id}">${t.label}${t.id === 'trade' && level < MAX_LEVEL ? ' 🔒' : ''}</button>`).join('')}
    </div>
    ${message ? `<div class="shop-message">${message}</div>` : ''}
    <div class="mev-content">${{ pass: passHtml, tasks: tasksHtml, shop: shopHtml, trade: tradeHtml }[activeTab]()}</div>
  `
}

function passHtml() {
  const level = passLevel()
  const premiumBtn = state.passPremium
    ? '<div class="mev-premium-on">👑 Prémiový pass aktívny</div>'
    : `<button class="mev-premium" data-mev="premium" ${state.diamonds >= PREMIUM_PRICE ? '' : 'disabled'}>
         👑 Odomknúť prémiový pass za ${PREMIUM_PRICE} 💎 ${state.diamonds >= PREMIUM_PRICE ? '' : '(máš ' + state.diamonds + ' 💎)'}
       </button>`
  let rows = ''
  for (let n = 1; n <= MAX_LEVEL; n++) {
    const reached = level >= n
    const f = freeReward(n), p = premiumReward(n)
    rows += `
      <div class="mev-row ${reached ? 'reached' : ''} ${n === level + 1 ? 'next' : ''} ${n % 10 === 0 ? 'milestone' : ''}">
        <span class="mev-row-num">${n}</span>
        <span class="mev-reward free">${reached ? '✅ ' : ''}${rewardLabel(f)}</span>
        <span class="mev-reward premium ${state.passPremium ? '' : 'locked'}">${state.passPremium ? (reached ? '✅ ' : '') : '🔒 '}${rewardLabel(p)}</span>
      </div>`
  }
  return `
    <p class="mev-note">⭐ získaš za partie majstrov, dennú výzvu (+1, bezchybná +2), puzzle týždňa (+3), partiu týždňa, denné úlohy (+1) a týždennú úlohu (+5). Každých ${STARS_PER_LEVEL} ⭐ = ďalšia úroveň.</p>
    ${premiumBtn}
    <div class="mev-row mev-row-head"><span>#</span><span>🆓 Zadarmo</span><span>👑 Prémium</span></div>
    <div class="mev-rows">${rows}</div>`
}

function taskHtml(t, stars) {
  const def = ALL_TASKS.find(d => d.id === t.id)
  if (!def) return ''
  const pct = Math.round((t.progress / def.target) * 100)
  return `
    <div class="quest-item ${t.done ? 'quest-done' : ''}">
      <div class="quest-top"><span class="quest-label">${t.done ? '✅' : '⬜'} ${def.label}</span><span class="quest-reward">+${stars} ⭐</span></div>
      <div class="quest-track"><div class="quest-bar" style="width:${pct}%"></div></div>
      <div class="quest-progress">${t.progress} / ${def.target}</div>
    </div>`
}

function tasksHtml() {
  syncTasks()
  return `
    <p class="mev-note">Každý deň 3 nové denné úlohy (<b>+${DAILY_TASK_STARS} ⭐</b>) a každý týždeň 1 veľká týždenná úloha (<b>+${WEEKLY_TASK_STARS} ⭐</b>, nová v pondelok).</p>
    ${weeklyGameHtml()}
    <div class="mev-task-head">📅 Denné úlohy</div>
    ${state.eventDailyTasks.map(t => taskHtml(t, DAILY_TASK_STARS)).join('')}
    <div class="mev-task-head">🗓 Týždenná úloha</div>
    ${state.eventTasks.map(t => taskHtml(t, WEEKLY_TASK_STARS)).join('')}`
}

function shopPreview(item) {
  if (item.type === 'board') return '<span class="mev-board-preview">' + Array.from({ length: 16 }, (_, i) =>
    `<span class="${(Math.floor(i / 4) + i) % 2 === 0 ? 'tour-light' : 'tour-dark'}"></span>`).join('') + '</span>'
  if (item.type === 'frame') return avatarHtml(state.equippedIcon, item.id, 'md')
  if (item.type === 'name') return nameHtml(item.id)
  return avatarHtml(item.id, state.equippedFrame, 'md')
}

function boostCardHtml() {
  const left = boostLeft(), min = BOOST_MS / 60000
  const btn = state.trophies < BOOST_TROPHIES ? `<button class="shop-btn locked" disabled>🏆 ${BOOST_TROPHIES}</button>`
    : pendingBuyId === 'boost' ? `<button class="shop-btn confirm" data-mev="boost">Kúpiť za ${BOOST_TROPHIES} 🏆?</button>`
    : `<button class="shop-btn price trophies" data-mev="boost">🏆 ${BOOST_TROPHIES}</button>`
  return `<div class="mev-boost">
      <span class="mev-boost-ic">⚡</span>
      <span class="mev-boost-txt"><b>Mini bonus: 2× mince na ${min} min</b><br>
        <small>${left ? `Beží ešte <b>${fmtBoost(left)}</b> — ďalší nákup pridá ${min} min.` : 'Za úlohy dostaneš dvojnásobok mincí. S hodinkou sa nenásobí.'}</small></span>
      ${btn}
    </div>`
}

function shopHtml() {
  return `
    <p class="mev-note">Limitované veci za 🏆 trofeje — kúpiť sa dajú len počas eventu, kúpené ostanú navždy.</p>
    ${boostCardHtml()}
    ${eventPackHtml({ attr: 'data-mev="hints"', icon: '🏆', price: HINT_TROPHIES, balance: state.trophies, pending: pendingBuyId === 'hints', cls: 'trophies' })}
    <div class="shop-grid">${getEventItems('masters2027').map(item => {
      const used = item.type === 'board' ? localStorage.getItem('boardTheme') === item.value
        : state[{ icon: 'equippedIcon', frame: 'equippedFrame', name: 'equippedNameStyle' }[item.type]] === item.id
      let btn
      if (used) btn = '<button class="shop-btn equipped" disabled>✓ Používaš</button>'
      else if (isOwned(item)) btn = `<button class="shop-btn equip" data-mev="use" data-id="${item.id}">Použiť</button>`
      else if (state.trophies < item.price) btn = `<button class="shop-btn locked" disabled>${CURRENCY_ICON.trophies} ${item.price}</button>`
      else if (pendingBuyId === item.id) btn = `<button class="shop-btn confirm" data-mev="buy" data-id="${item.id}">Kúpiť za ${item.price} 🏆?</button>`
      else btn = `<button class="shop-btn price trophies" data-mev="buy" data-id="${item.id}">🏆 ${item.price}</button>`
      return `
        <div class="shop-item rarity-event ${used ? 'is-equipped' : ''}">
          <div class="shop-item-preview">${shopPreview(item)}</div>
          <div class="shop-item-name">${item.name}</div>
          <div class="shop-item-rarity">Limitované</div>
          ${btn}
        </div>`
    }).join('')}</div>`
}

function tradeHtml() {
  if (passLevel() < MAX_LEVEL) {
    return `
      <div class="mev-trade-locked">
        <div class="mev-trade-icon">🔒</div>
        <p>Výmenník sa odomkne po dokončení všetkých <b>${MAX_LEVEL} úrovní</b> passu.</p>
        <p>Potom môžeš každú ďalšiu ⭐ meniť: <b>${STARS_PER_TROPHY} ⭐ = 1 🏆</b>.</p>
      </div>`
  }
  const can = Math.floor(tradableStars() / STARS_PER_TROPHY)
  return `
    <div class="mev-trade">
      <p>⭐ navyše (nad dokončený pass): <b>${tradableStars()}</b></p>
      <p class="mev-note">${STARS_PER_TROPHY} ⭐ = 1 🏆</p>
      <div class="btn-row">
        <button data-mev="trade" data-n="1" ${can >= 1 ? '' : 'disabled'}>Vymeniť ${STARS_PER_TROPHY} ⭐ → 1 🏆</button>
        <button data-mev="trade" data-n="${can}" ${can >= 2 ? '' : 'disabled'}>Všetko (${can} 🏆)</button>
      </div>
    </div>`
}
