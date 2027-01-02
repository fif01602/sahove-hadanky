// 🛠️ ADMIN PANEL
// Na localhoste (SPUSTIT.bat) sú všetky karty; testovacie menia len dáta v tomto prehliadači.
// Na webe (aj v mobile) sa otvorí cez adresu ?admin a po prihlásení sú tam len živé karty a Eventy.
//  • Čas: posun času (appka „myslí“, že je iný dátum) — viď js/admin-time.js
//  • Peňaženka: mince, 💎, 🎁, 🏆, 💝, lístky, zmrazovače
//  • Veci z obchodu, úspechy, resety eventov, prehľad eventov
//  • 🎉 Šťastná hodinka: prihlásený admin = naživo všetkým hráčom cez Firebase;
//    neprihlásený na localhoste = skúška len na tomto počítači (happy-hour.json)
//  • 💬 Správy, 🎟️ Kódy, 🎯 Questy (aj 🌍 globálne), ⚔️ Bossovia a ⚡ Boosty: tiež naživo cez Firebase
// Otvorenie: Menu → 🛠️ Admin, alebo Ctrl + Shift + A.

import { state, saveAll } from './state.js'
import { CALENDAR } from './event-calendar.js'
import { getAllItems } from './shop.js'
import { ACHIEVEMENTS } from './achievements.js'
import { BONUSES, MULTS, getSource, isLiveReady, getRemoteReleases, reloadHappyHours, activeHappyHour, describeHour } from './happy-hour.js'
import { RELEASES, isReleased } from './releases.js'
import { PER_TIER } from './season.js'
import { SILV_COUNTER, NEW_YEAR } from './silvester.js'
import { FRESH_MS } from './live-messages.js'
import { QUEST_TYPES, KEEP_MS, questText, questCount } from './live-quests.js'
import { BOSSES, bossDamage, bossDead } from './live-boss.js'
import { BOOST_KINDS, BOOST_MULTS, boostLabel } from './live-boosts.js'
import { TIMER_PLACES, TIMER_ICONS, timerHtml as timerPreview } from './live-timers.js'
import { SDAYS, dayKey, statIds, readStats } from './live-stats.js'
import { normalizeCode, sha256, isBuiltInCode } from './promo.js'
import { isAdminLogged, restoreAdmin, loginAdmin, logoutAdmin, saveLive, createCount, deleteCount, getCount, listReports, deleteReport } from './firebase.js'
import { REASONS } from './report.js'
import { paperHtml, published as newsPublished } from './news.js'

const $ = id => document.getElementById(id)
const isLocal = () => location.hostname === 'localhost' || location.hostname === '127.0.0.1'
const RealDate = window.__adminRealDate || Date
const offset = () => parseInt(localStorage.getItem('adminTimeOffset'), 10) || 0

let tab = isLocal() ? 'time' : 'happy'
let busy = false
const LIVE_TABS = ['happy', 'rel', 'msgs', 'codes', 'quests', 'boss', 'boost', 'timer', 'race', 'news', 'stats']
let flash = ''
let itemFilter = 'event'
let tick = null

// Na webe je panel skrytý; ukáže sa cez ?admin alebo na zariadení, kde sa už admin prihlásil.
const webAdmin = () => new URLSearchParams(location.search).has('admin') || localStorage.getItem('adminDevice') === '1'
const canOpen = () => isLocal() || webAdmin()

export function initAdmin() {
  if (!canOpen()) return
  const btn = $('adminBtn')
  if (btn) btn.style.display = ''
  $('adminModal').addEventListener('click', onClick)
  $('adminModal').addEventListener('submit', onLogin)
  document.addEventListener('keydown', e => {
    if (isLocal() && e.ctrlKey && e.shiftKey && (e.key === 'A' || e.key === 'a')) { e.preventDefault(); openAdmin() }
    if (e.key === 'Escape' && $('adminModal').classList.contains('open')) closeAdmin()
  })
  if (offset()) showTimeBadge()
  if (!isLocal() && new URLSearchParams(location.search).has('admin')) openAdmin()
}

export function openAdmin() {
  if (!canOpen()) return
  $('adminModal').classList.add('open')
  $('adminBackdrop').classList.add('open')
  render()
  clearInterval(tick)
  tick = setInterval(() => { if (tab === 'time' || tab === 'events') render() }, 1000)
  if (!isAdminLogged()) restoreAdmin().then(ok => { if (ok) { if (tab === 'stats') loadStats(); else render(); statsKeepAlive() } }).catch(() => {})
  else statsKeepAlive()
}

async function onLogin(e) {
  e.preventDefault()
  if (busy) return
  busy = true
  const email = $('admEmail').value.trim(), pass = $('admPass').value
  $('admLoginBtn').textContent = '⏳ Prihlasujem…'
  try {
    await loginAdmin(email, pass)
    localStorage.setItem('adminDevice', '1')
    flash = '✅ Si prihlásený.'
    statsKeepAlive()
    if (tab === 'stats') loadStats()
  } catch (err) {
    const c = err.code || err.message || ''
    flash = c.includes('network') || c.includes('fetch') ? '❌ Firebase sa nedá načítať. Skontroluj internet.'
      : c.includes('too-many') ? '❌ Príliš veľa pokusov. Skús to o chvíľu.'
      : c === 'not-admin' ? '❌ Tento účet nie je admin (nesedí User UID).'
      : c.includes('invalid') || c.includes('wrong') || c.includes('not-found') ? '❌ Zlý e-mail alebo heslo.'
      : '❌ Prihlásenie zlyhalo: ' + escapeHtml(c)
  }
  busy = false
  render()
}

export function closeAdmin() {
  clearInterval(tick)
  $('adminModal').classList.remove('open')
  $('adminBackdrop').classList.remove('open')
}

// Odznak v rohu, aby si nezabudol, že čas je posunutý.
function showTimeBadge() {
  const b = document.createElement('button')
  b.id = 'adminTimeBadge'
  b.textContent = '⏰ ' + fmt(new Date())
  b.title = 'Čas je posunutý adminom — klikni pre admin panel'
  b.addEventListener('click', openAdmin)
  document.body.appendChild(b)
  setInterval(() => { b.textContent = '⏰ ' + fmt(new Date()) }, 1000)
}

// ---------- pomocné ----------

const pad = n => String(n).padStart(2, '0')
function fmt(d) {
  return `${d.getDate()}. ${d.getMonth() + 1}. ${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}
function toInput(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function setTime(target) {
  const ms = new RealDate(target).getTime()
  if (isNaN(ms)) { flash = '❌ Zlý dátum'; render(); return }
  localStorage.setItem('adminTimeOffset', String(ms - RealDate.now()))
  location.reload()
}

function resetTime() {
  localStorage.removeItem('adminTimeOffset')
  location.reload()
}

function saveAndReload() {
  saveAll()
  location.reload()
}

function removeKeys(keys) {
  keys.forEach(k => localStorage.removeItem(k))
  location.reload()
}

const RESETS = {
  xmas:     { label: '🎄 Vianočný event', keys: ['giftCoins', 'giftCoinsEarnedTotal', 'eventTickets', 'eventTicketRefillAt', 'eventGamesPlayed', 'eventPerfectGames', 'adventOpened', 'treeOwned', 'treeSlots', 'treeToggles', 'fwOwned', 'fwSlots', 'fwToggles', 'xmasTrade', 'coinBoostUntil'] },
  pet:      { label: '🐾 Maznáčik', keys: ['pet'] },
  wheel:    { label: '🎡 Koleso šťastia (dnešné zatočenia)', keys: ['wheel'] },
  valentin: { label: '💘 Valentín', keys: ['val'] },
  masters:  { label: '🏛️ Majstri šachu (pass, úlohy, 🏆)', keys: ['passStars', 'passStarsTraded', 'passPremium', 'passFreeClaimed', 'passPremiumClaimed', 'trophies', 'eventDailyDate', 'eventDailyTasks', 'eventTasksWeek', 'eventTasks', 'passDailyCreditDate'] },
  mastersProg: { label: '♟️ Exploring Masters (partie, mastery)', keys: ['mastersProgress', 'masteryClaimed', 'masteryRewardsClaimed', 'mastersGamesCompleted'] },
  tourney:  { label: '🏆 Týždenný turnaj', keys: ['tourney', 'tourneyFriends', 'tourneyHistory', 'tourneyBuddies', 'tourneysPlayed', 'tourneyBest', 'tourneyPerfect'] },
  album:    { label: '🃏 Album kariet', keys: ['albumCards', 'albumSetsDone', 'albumComplete', 'albumPacksOpened'] },
  teacher:  { label: '👩‍🏫 Režim učiteľa + 🏫 Triedne výzvy', keys: ['teacherSets', 'teacherDone', 'studentResults', 'classJoined', 'classChallenges'] },
  codes:    { label: '🎟️ Použité promo kódy', keys: ['redeemedCodes'] },
  tour:     { label: '👋 Návod pre nováčikov (ukáže sa znova)', keys: ['tourDone'] },
}

const WALLET = [
  { key: 'coins',          label: '🪙 Mince',             get: () => state.coins,          set: n => { state.coins = n } },
  { key: 'diamonds',       label: '💎 Diamanty',          get: () => state.diamonds,       set: n => { state.diamonds = n } },
  { key: 'giftCoins',      label: '🎁 Darčekové mince',   get: () => state.giftCoins,      set: n => { state.giftCoins = n } },
  { key: 'eventTickets',   label: '🎟️ Lístky (Vianoce)',  get: () => state.eventTickets,   set: n => { state.eventTickets = n; state.eventTicketRefillAt = 0 } },
  { key: 'trophies',       label: '🏆 Trofeje',           get: () => state.trophies,       set: n => { state.trophies = n } },
  { key: 'passStars',      label: '⭐ Hviezdy passu',     get: () => state.passStars,      set: n => { state.passStars = n } },
  { key: 'hearts',         label: '💝 Srdiečka',          get: () => state.val.hearts,     set: n => { state.val.hearts = n } },
  { key: 'valTickets',     label: '🎟️ Lístky (Valentín)', get: () => state.val.tickets,    set: n => { state.val.tickets = n; state.val.refillAt = 0 } },
  { key: 'streakFreezers', label: '❄️ Zmrazovače',        get: () => state.streakFreezers, set: n => { state.streakFreezers = n } },
]

// ---------- kliky ----------

function onClick(e) {
  const el = e.target.closest('[data-adm]')
  if (!el) return
  const a = el.dataset.adm
  flash = ''
  if (a === 'close') return closeAdmin()
  if (a === 'tab') { tab = el.dataset.tab; if (tab === 'stats') loadStats(); return render() }
  if (a === 'statsreload') return loadStats()
  if (a === 'repload') return loadReports()

  if (a === 'settime') return setTime($('admTimeInput').value)
  if (a === 'jump') return setTime(el.dataset.at)
  if (a === 'shift') return setTime(RealDate.now() + offset() + parseInt(el.dataset.ms, 10))
  if (a === 'realtime') return resetTime()

  if (a === 'wallet') {
    WALLET.forEach(w => {
      const v = parseInt($('adm_' + w.key).value, 10)
      if (!isNaN(v) && v >= 0) w.set(v)
    })
    return saveAndReload()
  }
  if (a === 'rich') {
    state.coins = 99999; state.diamonds = 9999; state.giftCoins = 999; state.trophies = 999; state.val.hearts = 999
    return saveAndReload()
  }

  if (a === 'filter') { itemFilter = el.dataset.f; return render() }
  if (a === 'toggleitem') {
    const id = el.dataset.id
    const i = state.ownedItems.indexOf(id)
    if (i >= 0) state.ownedItems.splice(i, 1)
    else state.ownedItems.push(id)
    saveAll()
    return render()
  }
  if (a === 'unlockitems') {
    filteredItems().forEach(it => { if (it.price !== 0 && !state.ownedItems.includes(it.id)) state.ownedItems.push(it.id) })
    return saveAndReload()
  }
  if (a === 'lockitems') {
    const ids = new Set(filteredItems().map(it => it.id))
    state.ownedItems = state.ownedItems.filter(id => !ids.has(id))
    return saveAndReload()
  }

  if (a === 'achall') {
    state.unlockedAchievements = ACHIEVEMENTS.map(x => x.id)
    return saveAndReload()
  }
  if (a === 'achnone') {
    state.unlockedAchievements = []
    return saveAndReload()
  }
  if (a === 'achtoggle') {
    const id = el.dataset.id
    const i = state.unlockedAchievements.indexOf(id)
    if (i >= 0) state.unlockedAchievements.splice(i, 1)
    else state.unlockedAchievements.push(id)
    saveAll()
    return render()
  }

  if (a === 'logout') {
    return logoutAdmin().then(() => { localStorage.removeItem('adminDevice'); flash = '👋 Odhlásené.' })
      .catch(() => { flash = '❌ Odhlásenie sa nepodarilo.' }).then(render)
  }
  if (a === 'hhadd') return addHappyHour()
  if (a === 'relplan') return planRelease(el.dataset.id)
  if (a === 'ssadd') return addSeason()
  if (a === 'ssweek') return seasonWeek(el.dataset.id)
  if (a === 'msgadd') return addMessage()
  if (a === 'msgdel') return saveData({ messages: getSource(isAdminLogged()).messages.filter(m => m.id !== el.dataset.id) }, '🗑️ Správa zrušená.')
  if (a === 'codeadd') return addCode()
  if (a === 'questadd') return addQuest()
  if (a === 'weekadd') return addWeeks()
  if (a === 'cutscene') { closeAdmin(); return import('./cutscene.js').then(m => m.playCutscene(el.dataset.id)) }
  if (a === 'tquick') return timerQuick(el)
  if (a === 'tprev') return timerShowPreview()
  if (a === 'tadd') return addTimer()
  if (a === 'raceadd') return addRace()
  if (a === 'nwprev') return newsPreview()
  if (a === 'nwreroll') { nwPuzzle = null; return newsPreview() }
  if (a === 'nwadd') return addNews()
  if (a === 'nwquick') return newsQuick(el)
  if (a === 'bossadd') return addBoss()
  if (a === 'boostadd') return addBoosts()
  if (a === 'boostdel') return saveData({ boosts: getSource(isAdminLogged()).boosts.filter(b => b.id !== el.dataset.id) }, '⏹ Boost vypnutý.')
  if (a === 'bosshp') return setBossHp(el.dataset.id)
  if (a === 'bossdel' || a === 'questdel' || a === 'codedel' || a === 'hhdel' || a === 'hhstop' || a === 'relnow' || a === 'relcancel' || a === 'ssdel' || a === 'ssstop' || a === 'timerdel' || a === 'repdel' || a === 'racedel' || a === 'nwdel') {
    if (el.dataset.confirm !== '1') { el.dataset.confirm = '1'; el.textContent = 'Naozaj?'; return }
    if (a === 'bossdel') return deleteBoss(el.dataset.id)
    if (a === 'questdel') return deleteQuest(el.dataset.id)
    if (a === 'repdel') return removeReport(el.dataset.id)
    if (a === 'nwdel') return saveData({ news: (getSource(isAdminLogged()).news || []).filter(n => n.id !== el.dataset.id) }, '🗑️ Noviny zmazané.')
    if (a === 'racedel') return saveData({ races: (getSource(isAdminLogged()).races || []).filter(r => r.id !== el.dataset.id) }, '⏹ Preteky zrušené.')
    if (a === 'timerdel') return saveData({ timers: (getSource(isAdminLogged()).timers || []).filter(t => t.id !== el.dataset.id) }, '⏹ Timer zrušený.')
    if (a === 'codedel') return saveData({ codes: getSource(isAdminLogged()).codes.filter(c => c.hash !== el.dataset.id) }, '🗑️ Kód zrušený.')
    if (a === 'hhdel') return deleteHour(parseInt(el.dataset.i, 10))
    if (a === 'hhstop') return stopHour(parseInt(el.dataset.i, 10))
    if (a === 'relcancel') return cancelRelease(el.dataset.id)
    if (a === 'ssdel') return deleteSeason(el.dataset.id)
    if (a === 'ssstop') return stopSeason(el.dataset.id)
    return releaseNow(el.dataset.id)
  }

  if (a === 'reset') {
    const r = RESETS[el.dataset.r]
    if (el.dataset.confirm !== '1') { el.dataset.confirm = '1'; el.textContent = '⚠️ Naozaj? Klikni znova'; return }
    return removeKeys(r.keys)
  }
  if (a === 'wipe') {
    if (el.dataset.confirm !== '1') { el.dataset.confirm = '1'; el.textContent = '⚠️ Naozaj zmazať CELÝ profil? Klikni znova'; return }
    const keep = localStorage.getItem('adminTimeOffset')
    localStorage.clear()
    if (keep) localStorage.setItem('adminTimeOffset', keep)
    location.reload()
  }
}

// ---------- vykreslenie ----------

function render() {
  const all = [['time', '⏰ Čas'], ['wallet', '💰 Peňaženka'], ['items', '🎁 Veci'], ['ach', '🏅 Úspechy'], ['reset', '🔄 Reset'], ['events', '📋 Eventy'], ['happy', '🎉 Hodinka'], ['rel', '🌟 Sezóny'], ['msgs', '💬 Správy'], ['codes', '🎟️ Kódy'], ['quests', '🎯 Questy'], ['boss', '⚔️ Bossovia'], ['boost', '⚡ Boosty'], ['timer', '⏱️ Timer'], ['race', '🏁 Preteky'], ['news', '🗞️ Noviny'], ['stats', '📊 Hráči']]
  const tabs = isLocal() ? all : all.filter(([id]) => LIVE_TABS.includes(id) || id === 'events')
  const focused = document.activeElement && document.activeElement.id
  // počas písania do políčka neprekresľuj (odpočet by zmazal rozpísaný text)
  if (focused && focused.startsWith('adm') && (tab === 'time' || tab === 'events')) return
  $('adminModal').innerHTML = `
    <div class="adm-head">
      <h2>🛠️ Admin panel</h2>
      <button class="adm-close" data-adm="close" title="Zavrieť">✕</button>
    </div>
    <p class="adm-note">${LIVE_TABS.includes(tab) ? (isAdminLogged() ? '🟢 Prihlásený — zmeny tu vidia hneď VŠETCI hráči.' : '⚪ Neprihlásený.') : isLocal() ? 'Táto karta mení iba dáta v tomto prehliadači — ostatných hráčov sa netýka.' : 'Prehľad eventov.'}</p>
    <div class="adm-tabs">${tabs.map(([id, l]) => `<button class="${tab === id ? 'active' : ''}" data-adm="tab" data-tab="${id}">${l}</button>`).join('')}</div>
    ${flash ? `<div class="adm-flash adm-top ${/^❌/.test(flash) ? '' : 'adm-ok'}">${flash}</div>` : ''}
    <div class="adm-body">${tabHtml()}</div>`
}

function tabHtml() {
  if (tab === 'time') return timeHtml()
  if (tab === 'wallet') return walletHtml()
  if (tab === 'items') return itemsHtml()
  if (tab === 'ach') return achHtml()
  if (tab === 'reset') return resetHtml()
  if (tab === 'happy') return happyHtml()
  if (tab === 'rel') return relHtml()
  if (tab === 'msgs') return msgsHtml()
  if (tab === 'codes') return codesHtml()
  if (tab === 'quests') return questsHtml()
  if (tab === 'boss') return bossHtml()
  if (tab === 'boost') return boostHtml()
  if (tab === 'timer') return timerTabHtml()
  if (tab === 'race') return raceTabHtml()
  if (tab === 'news') return newsTabHtml()
  if (tab === 'stats') return statsHtml()
  return eventsHtml()
}

function timeHtml() {
  const now = new Date()
  const off = offset()
  const jumps = CALENDAR.flatMap(c => {
    const out = [{ at: c.start, label: `${c.icon} ${c.name} — začiatok` }]
    if (c.end) {
      const before = new RealDate(new RealDate(c.end).getTime() - 5 * 60000)
      out.push({ at: toInput(before), label: `${c.icon} ${c.name} — 5 min pred koncom` })
    }
    return out
  })
  return `
    <div class="adm-time-now ${off ? 'shifted' : ''}">
      <div>Appka si myslí, že je:</div>
      <b>${fmt(now)}</b>
      <div class="adm-small">${off ? `posun ${off > 0 ? '+' : '−'}${Math.round(Math.abs(off) / 3600000)} h od skutočného času` : 'skutočný čas'}</div>
    </div>
    <div class="adm-row">
      <input type="datetime-local" id="admTimeInput" value="${toInput(now)}">
      <button data-adm="settime">Nastaviť</button>
      ${off ? '<button class="adm-danger" data-adm="realtime">↩ Skutočný čas</button>' : ''}
    </div>
    <div class="adm-row">
      <button data-adm="shift" data-ms="${3600000}">+1 h</button>
      <button data-adm="shift" data-ms="${86400000}">+1 deň</button>
      <button data-adm="shift" data-ms="${7 * 86400000}">+7 dní</button>
      <button data-adm="shift" data-ms="${-86400000}">−1 deň</button>
    </div>
    <h3>Skok na event</h3>
    <div class="adm-jumps">${jumps.map(j => `<button data-adm="jump" data-at="${j.at}">${j.label}</button>`).join('')}</div>
    <p class="adm-small">Po zmene času sa stránka obnoví. Kým je čas posunutý, vľavo dole svieti ⏰.
    Pozor: všetko, čo v posunutom čase získaš (srdiečka, odmeny…), ostane uložené.</p>`
}

function walletHtml() {
  return `
    <div class="adm-wallet">${WALLET.map(w => `
      <label>${w.label}<input type="number" min="0" id="adm_${w.key}" value="${w.get()}"></label>`).join('')}
    </div>
    <div class="adm-row">
      <button data-adm="wallet">💾 Uložiť</button>
      <button data-adm="rich">🤑 Všetkého veľa</button>
    </div>`
}

function filteredItems() {
  const all = getAllItems().filter(it => it.price !== 0)
  if (itemFilter === 'all') return all
  if (itemFilter === 'event') return all.filter(it => it.event)
  return all.filter(it => it.type === itemFilter)
}

function itemsHtml() {
  const filters = [['event', 'Limitované'], ['all', 'Všetko'], ['icon', 'Ikony'], ['frame', 'Rámčeky'], ['name', 'Mená'], ['effect', 'Efekty'], ['pieces', 'Figúrky'], ['board', 'Šachovnice'], ['sound', 'Zvuky']]
  const items = filteredItems()
  return `
    <div class="adm-filters">${filters.map(([f, l]) => `<button class="${itemFilter === f ? 'active' : ''}" data-adm="filter" data-f="${f}">${l}</button>`).join('')}</div>
    <div class="adm-row">
      <button data-adm="unlockitems">🔓 Odomknúť zobrazené (${items.length})</button>
      <button class="adm-danger" data-adm="lockitems">🔒 Zamknúť zobrazené</button>
    </div>
    <div class="adm-list">${items.map(it => {
      const own = state.ownedItems.includes(it.id)
      return `<button class="adm-item ${own ? 'own' : ''}" data-adm="toggleitem" data-id="${it.id}">
        <span>${own ? '✅' : '⬜'}</span> ${it.value && it.type === 'icon' ? it.value : it.emoji || ''} ${it.name}
        <small>${it.event || it.type}</small></button>`
    }).join('')}</div>`
}

function achHtml() {
  const n = state.unlockedAchievements.length
  return `
    <div class="adm-row">
      <span>Odomknuté: <b>${n}</b> / ${ACHIEVEMENTS.length}</span>
      <button data-adm="achall">🔓 Všetky</button>
      <button class="adm-danger" data-adm="achnone">🔒 Žiadne</button>
    </div>
    <div class="adm-list">${ACHIEVEMENTS.map(a => {
      const on = state.unlockedAchievements.includes(a.id)
      return `<button class="adm-item ${on ? 'own' : ''}" data-adm="achtoggle" data-id="${a.id}"><span>${on ? '✅' : '⬜'}</span> ${a.label}<small>${a.id}</small></button>`
    }).join('')}</div>`
}

function resetHtml() {
  return `
    <p class="adm-small">Reset vymaže uložené dáta danej časti a obnoví stránku. Druhým klikom potvrdíš.</p>
    <div class="adm-resets">${Object.entries(RESETS).map(([id, r]) =>
      `<button data-adm="reset" data-r="${id}">${r.label}</button>`).join('')}</div>
    <h3>Celý profil</h3>
    <button class="adm-danger adm-wide" data-adm="wipe">🗑️ Zmazať všetko (ako nový hráč)</button>`
}

function eventsHtml() {
  const now = Date.now()
  const rows = CALENDAR.map(c => {
    const s = new Date(c.start).getTime()
    const e = c.end ? new Date(c.end).getTime() : null
    let st, cls
    if (now < s) { st = 'čaká · o ' + left(s - now); cls = 'wait' }
    else if (e && now >= e) { st = 'skončil'; cls = 'done' }
    else { st = e ? 'beží · koniec o ' + left(e - now) : 'vydané'; cls = 'live' }
    return `<div class="adm-ev ${cls}"><span>${c.icon} ${c.name}</span><small>${st}</small></div>`
  }).join('')
  return `<p class="adm-small">Podľa času v appke (${fmt(new Date())}).</p>${rows}`
}

function left(ms) {
  const d = Math.floor(ms / 86400000)
  const h = Math.floor((ms % 86400000) / 3600000)
  const m = Math.floor((ms % 3600000) / 60000)
  return d ? `${d} d ${h} h` : h ? `${h} h ${m} min` : `${m} min`
}

// ---------- 🎉 šťastná hodinka ----------

function loginHtml() {
  return `
    <form class="adm-login">
      <b>🔑 Prihlásenie admina</b>
      <input type="email" id="admEmail" placeholder="e-mail" autocomplete="username" required>
      <input type="password" id="admPass" placeholder="heslo" autocomplete="current-password" required>
      <button type="submit" id="admLoginBtn" class="adm-wide">Prihlásiť sa</button>
    </form>`
}

// Hore na živých kartách: prihlásený = naživo, inak prihlásenie + skúška.
function liveHead(live) {
  return live
    ? `<div class="adm-row adm-live"><span>🟢 Naživo: čo tu uložíš, uvidia hráči do pár sekúnd. Nič netreba pushovať.</span><button data-adm="logout">Odhlásiť</button></div>
         ${offset() ? '<div class="adm-flash">⏰ Máš posunutý čas. Pred ukladaním naživo ho vráť na skutočný (karta Čas).</div>' : ''}`
      : `${loginHtml()}<p class="adm-small">🧪 Bez prihlásenia sa všetko uloží <b>len na skúšku na tomto počítači</b>, hráči to neuvidia.</p>`
}

function happyHtml() {
  const live = isAdminLogged()
  if (!live && !isLocal()) return loginHtml()
  const now = Date.now()
  const start = new Date(Math.ceil((now + 10 * 60000) / (5 * 60000)) * 5 * 60000) // o ~10 min, zaokrúhlené na 5 min
  const act = activeHappyHour()
  const list = getSource(live).hours
  const rels = getRemoteReleases()
  return `
    ${liveHead(live)}
    <div class="adm-time-now ${act ? 'shifted' : ''}">${act
      ? `🎉 Práve beží: <b>${act.list.map(h => describeHour(h) || '📢 ' + escapeHtml(h.msgs.join(' / '))).join(' + ')}</b>`
      : 'Teraz nebeží žiadna hodinka.'}
      <div class="adm-small">Pravidelná: každý piatok a nedeľu 18:00–19:00 (🪙 2× mince · 🎁 2× eventová mena)</div></div>

    <h3>Nová hodinka / oznam</h3>
    <label class="adm-final adm-now"><input type="checkbox" id="admHhNow"> ▶️ <b>Spustiť hneď</b> po uložení (čas začiatku sa nepoužije)</label>
    <div class="adm-row">
      <label class="adm-lbl">Začiatok <input type="datetime-local" id="admHhStart" value="${toInput(start)}"></label>
      <label class="adm-lbl">Dĺžka
        <select id="admHhLen">
          <option value="15">15 min</option><option value="30">30 min</option><option value="60" selected>1 hodina</option>
          <option value="120">2 hodiny</option><option value="180">3 hodiny</option><option value="360">6 hodín</option>
          <option value="1440">celý deň</option>
        </select></label>
      <label class="adm-lbl">Násobič
        <select id="admHhMult">${MULTS.map(m => `<option value="${m}">${m}×</option>`).join('')}</select></label>
    </div>
    <label class="adm-final"><input type="checkbox" id="admHhFinal"> 🔥 <b>Finále</b> — posledných
      <select id="admHhFinalMin"><option value="5">5</option><option value="10">10</option><option value="15" selected>15</option><option value="20">20</option><option value="30">30</option></select>
      minút bude násobič
      <select id="admHhFinalMult">${MULTS.map(m => `<option value="${m}" ${m === 5 ? 'selected' : ''}>${m}×</option>`).join('')}</select></label>
    <div class="adm-sub">Bonusy počas hodinky</div>
    <div class="adm-checks">${Object.entries(BONUSES).map(([id, b]) =>
      `<label><input type="checkbox" class="adm-hh-b" value="${id}" ${id === 'coins' ? 'checked' : ''}> ${b.icon} ${b.label('N')}</label>`).join('')}</div>
    <div class="adm-sub">🎁 Darček pre všetkých (každý ho dostane raz, keď počas hodinky otvorí appku)</div>
    <div class="adm-wallet">
      <label>🪙 Mince<input type="number" min="0" id="admHhGc" value="0"></label>
      <label>💎 Diamanty<input type="number" min="0" id="admHhGd" value="0"></label>
      <label>🎁 Eventová mena<input type="number" min="0" id="admHhGe" value="0" title="🎁 cez Vianoce, 💝 cez Valentína, ⭐ cez Majstrov"></label>
    </div>
    <div class="adm-sub">💬 Správy pre hráčov — <b>každý riadok = jedna správa</b>, v banneri sa striedajú po 10 sekúnd (nepovinné, max 10)</div>
    <textarea id="admHhMsg" class="adm-textarea" rows="4" placeholder="Ďakujem za 100 hráčov! 🎉&#10;Vo finále bude 5× bonus! 🔥&#10;Pozvi kamaráta a hrajte spolu ♟️"></textarea>
    <p class="adm-small">Bez bonusov aj darčeka, len so správou = <b>📢 oznam</b> (modrý banner).</p>
    <div class="adm-sub">🚀 Vydať update vo finále — zapne sa všetkým presne keď začne 🔥 finále (treba zaškrtnúť Finále)</div>
    <div class="adm-row">
      <select id="admHhRelease" class="adm-select">
        <option value="">— nevydávať nič —</option>
        ${RELEASES.filter(r => !rels[r.id]).map(r => `<option value="${r.id}">${r.name}</option>`).join('')}
      </select>
    </div>
    ${Object.keys(rels).length ? `<p class="adm-small">Naplánované / vydané: ${Object.entries(rels).map(([id, t]) =>
      `${escapeHtml((RELEASES.find(r => r.id === id) || { name: id }).name)} — ${fmt(new Date(t)).slice(0, -3)} ${new Date(t).getTime() <= now ? '✅' : '⏳'}`).join(' · ')}</p>` : ''}
    <div class="adm-sub">🎟️ Kód na limitovanú vec — ukáže sa <b>až vo 🔥 finále</b> (bez finále po prečítaní správ) a platí len kým beží</div>
    <div class="adm-row">
      <input type="text" id="admHhCode" maxlength="20" placeholder="napr. HODINKA5X (nepovinné)" style="text-transform:uppercase">
      <select id="admHhItem" class="adm-select">${getAllItems().filter(it => it.event === 'happyhour').map(it =>
        `<option value="${it.id}">${it.type === 'icon' ? it.value + ' ' : ''}${it.name}</option>`).join('')}</select>
    </div>
    <label class="adm-final">⚔️ <b>Boss v hodinke</b>
      <select id="admHhBoss"><option value="">— žiadny —</option>${Object.entries(BOSSES).filter(([t]) => t !== 'king').map(([t, B]) => `<option value="${t}">${B.icon} ${B.name}</option>`).join('')}</select>
      · životy <input type="number" min="1" max="100000" id="admHhBossHp" class="adm-hp" value="${BOSSES.dragon.hp}"><br>
      <small>Kód sa potom ukáže, až keď ho všetci spolu porazia. Vo finále sú údery dvojité.</small></label>
    <div class="adm-row">${repeatSelect('admHhRepeat')}</div>
    <p class="adm-small">Pri opakovaní bude 🎟️ kód a 🚀 update len v prvej hodinke (každý kód sa dá použiť raz). Boss, finále, darček aj správy budú v každej.</p>
    <button class="adm-wide" data-adm="hhadd">${live ? '📡 Uložiť naživo pre všetkých' : '🧪 Uložiť na skúšku'}</button>

    <h3>${live ? 'Naplánované naživo' : 'Skúšobné (len tento počítač)'}</h3>
    ${list.length ? list.map((h, i) => {
      const s = new Date(h.start).getTime(), e = new Date(h.end).getTime()
      const st = now < s ? 'čaká' : now < e ? 'beží' : 'skončila'
      return `<div class="adm-ev ${st === 'beží' ? 'live' : st === 'čaká' ? 'wait' : 'done'}">
        <span>${fmt(new Date(s)).slice(0, -3)} → ${fmt(new Date(e)).slice(-8, -3)}<br>
        ${h.final ? '🔥 finále · ' : ''}${h.boss ? '⚔️ boss · ' : ''}${describeHour(h) || '📢 oznam'}${h.code ? ` · 🎟️ <b>${escapeHtml(h.code)}</b>` : ''} ${h.msg ? h.msg.split('\n').map(m => `<i>„${escapeHtml(m)}“</i>`).join(' ') : ''}</span>
        <small>${st} ${st === 'beží' ? `<button class="adm-x" data-adm="hhstop" data-i="${i}" title="Ukončiť hneď">⏹ Stop</button>` : ''}<button class="adm-x" data-adm="hhdel" data-i="${i}" title="Zmazať">✕</button></small></div>`
    }).join('') : '<p class="adm-small">Žiadne.</p>'}
    <p class="adm-small">🚀 Vydať update hneď alebo na presný čas: karta <b>🚀 Updaty</b>.</p>`
}

function escapeHtml(t) {
  return String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

const toSec = d => toInput(d) + ':' + pad(d.getSeconds())
const msOf = t => new Date(t).getTime()

// Hodinka zmizne → jej ešte nevydaný update sa tiež odplánuje.
function dropReleases(gone) {
  const releases = { ...getSource(isAdminLogged()).releases }
  gone.forEach(h => { if (h.release && msOf(releases[h.release]) > Date.now()) delete releases[h.release] })
  return releases
}

function deleteHour(i) {
  const hours = getSource(isAdminLogged()).hours
  const h = hours[i]
  if (!h) return render()
  saveHappyHours(hours.filter(x => x !== h), '🗑️ Hodinka zmazaná.', dropReleases([h]), bossesAfter(hours.filter(x => x !== h)))
}

// Stop: bežiaca časť skončí teraz a nadväzujúce 🔥 finále sa zruší.
function stopHour(i) {
  const hours = getSource(isAdminLogged()).hours
  const h = hours[i]
  if (!h) return render()
  const fin = hours.filter(x => x !== h && x.final && x.start === h.end)
  const next = hours.filter(x => !fin.includes(x)).map(x => x === h ? { ...h, end: toSec(new Date()) } : x)
  // boss hodinky končí s ňou
  const bosses = getSource(isAdminLogged()).bosses.map(b => b.id === h.boss && msOf(b.end) > Date.now() ? { ...b, end: toSec(new Date()) } : b)
  saveHappyHours(next, '⏹ Hodinka ukončená.', dropReleases(fin), bosses)
}

// Zmazaná hodinka zoberie so sebou aj svojho bossa (ak ho nemá iná jej časť).
function bossesAfter(hours) {
  const { hours: before, bosses } = getSource(isAdminLogged())
  return bosses.filter(b => !(before.some(h => h.boss === b.id) && !hours.some(h => h.boss === b.id) && msOf(b.end) > Date.now()))
}

function releaseNow(id) {
  const src = getSource(isAdminLogged())
  saveData({ releases: { ...src.releases, [id]: toSec(new Date()) } }, '🚀 Update vydaný všetkým: ' + releaseLabel(id))
}

// ---------- 🚀 updaty ----------

const REL_NOTES = { pozvi: '⚠️ Pred vydaním musia byť vo Firebase nové pravidlá (invites).' }
const releaseLabel = id => (RELEASES.find(r => r.id === id) || { name: id }).name

function relHtml() {
  const live = isAdminLogged()
  if (!live && !isLocal()) return loginHtml()
  const { releases, hours } = getSource(live)
  const now = Date.now()
  const def = new Date(nextFriday().getTime() - 10 * 60000) // piatok 18:50 = typické finále
  const rows = RELEASES.map(r => {
    const t = releases[r.id] ? msOf(releases[r.id]) : 0
    const hour = hours.find(h => h.release === r.id && msOf(h.end) > now)
    const ss = (getSource(live).seasons || []).find(x => (x.updates || []).includes(r.id))
    const done = t && t <= now
    const status = done ? `✅ Vydané ${fmt(new Date(t)).slice(0, -3)}`
      : t ? `⏳ Vyjde ${fmt(new Date(t)).slice(0, -3)}${hour ? ' · 🔥 vo finále hodinky' : ''}${ss ? ` · 🌟 v sezóne ${escapeHtml(ss.name)}` : ''}`
      : '🙈 Skryté — hráči ho nevidia'
    const preview = isLocal() ? ` <a class="adm-x" href="?release=${r.id}" title="Ukáže update len u teba (localhost)">👀 Náhľad</a>` : ''
    const acts = done ? '' : `
      <div class="adm-row adm-rel-acts">
        ${t ? `<button class="adm-x" data-adm="relcancel" data-id="${r.id}">✕ Zrušiť plán</button>`
          : `<input type="datetime-local" id="admRel-${r.id}" value="${toInput(def)}"><button class="adm-x" data-adm="relplan" data-id="${r.id}">⏰ Naplánovať</button>`}
        <button class="adm-x" data-adm="relnow" data-id="${r.id}">🚀 Vydať teraz</button>${preview}
      </div>`
    return { done, t, html: `<div class="adm-ev ${done ? 'done' : t ? 'wait' : ''} adm-rel"><span><b>${r.name}</b><br><small>${status}</small>${!done && REL_NOTES[r.id] ? `<br><small class="adm-warn">${REL_NOTES[r.id]}</small>` : ''}${acts}</span></div>` }
  })
  const waiting = rows.filter(x => !x.done).sort((a, b) => (a.t || Infinity) - (b.t || Infinity))
  const done = rows.filter(x => x.done).sort((a, b) => b.t - a.t)
  return `
    ${liveHead(live)}
    ${seasonHtml(live)}
    <h3>🎬 Cutscény eventov</h3>
    <p class="adm-small">Hráči ich uvidia sami raz, pri prvom otvorení počas eventu. Tu si ich pozrieš kedykoľvek (len u teba).</p>
    <div class="adm-quick">${[['masters', '🏛️ Exploring Masters · 6. 1.'], ['fasiangy', '🎭 Fašiangy · 5. 2.'], ['valentin', '💘 Valentín · 12. 2.']]
      .map(([id, l]) => `<button data-adm="cutscene" data-id="${id}">🎬 ${l}</button>`).join('')}</div>
    <h3>🚀 Jednotlivé updaty</h3>
    <p class="adm-small">Update je na webe hotový, ale skrytý. Tu ho vydáš <b>hneď</b> alebo na <b>presný čas</b>. Vo 🔥 finále hodinky ho vydáš na karte 🎉 Hodinka.</p>
    <h3>Čakajú (${waiting.length})</h3>
    ${waiting.map(x => x.html).join('') || '<p class="adm-small">Všetko je vydané. 🎉</p>'}
    <h3>Vydané (${done.length})</h3>
    ${done.map(x => x.html).join('') || '<p class="adm-small">Zatiaľ nič.</p>'}
    <p class="adm-small">⚠️ Vydanie sa nedá vrátiť späť — hráčom update ostane navždy. Naplánované vydanie sa dá zrušiť, kým nepríde jeho čas.</p>`
}

// ---------- 🌟 sezóny ----------

const SEASON_ICONS = ['❄️', '🌸', '☀️', '🍂', '🎄', '🐣', '🏆', '🚀', '🐉', '🌟']

function seasonHtml(live) {
  const { releases, hours, seasons = [] } = getSource(live)
  const now = Date.now()
  const free = RELEASES.filter(r => !releases[r.id])
  const finals = hours.filter(h => h.final && msOf(h.start) > now).sort((a, b) => msOf(a.start) - msOf(b.start))
  const list = seasons.slice().sort((a, b) => msOf(b.start) - msOf(a.start))
  return `
    <h3>🌟 Nová sezóna</h3>
    <p class="adm-small">Sezóna = balík updatov, ktoré vyjdu <b>naraz</b>, + 🎟️ sezónny pass (body za úlohy, odmeny na stupňoch, na konci limitovaná ikona sezóny).</p>
    <div class="adm-row">
      <label class="adm-lbl">Názov <input type="text" id="admSsName" maxlength="30" placeholder="napr. Zimná sezóna"></label>
      <label class="adm-lbl">Ikona <select id="admSsIcon">${SEASON_ICONS.map(i => `<option>${i}</option>`).join('')}</select></label>
    </div>
    <div class="adm-sub">🆕 Updaty v sezóne (vyjdú, keď sezóna začne)</div>
    <div class="adm-checks">${free.map(r => `<label><input type="checkbox" class="adm-ss-u" value="${r.id}"> ${r.name}</label>`).join('') || '<span class="adm-small">Žiadne skryté updaty — sezóna bude len s passom.</span>'}</div>
    <div class="adm-row">
      <label class="adm-lbl">Začiatok
        <select id="admSsWhen">
          <option value="now">▶️ hneď</option>
          <option value="at">⏰ presný čas ↓</option>
          ${finals.map(h => `<option value="h${msOf(h.start)}">🔥 finále hodinky ${fmt(new Date(h.start)).slice(0, -3)}</option>`).join('')}
        </select></label>
      <label class="adm-lbl">Čas <input type="datetime-local" id="admSsStart" value="${toInput(new Date(nextFriday().getTime() - 10 * 60000))}"></label>
    </div>
    <div class="adm-row">
      <label class="adm-lbl">Dĺžka <select id="admSsWeeks">${[1, 2, 3, 4, 6, 8].map(w => `<option value="${w}" ${w === 4 ? 'selected' : ''}>${w} ${w === 1 ? 'týždeň' : w < 5 ? 'týždne' : 'týždňov'}</option>`).join('')}</select></label>
      <label class="adm-lbl">Stupne passu <select id="admSsTiers">${[10, 20, 30].map(t => `<option value="${t}" ${t === 20 ? 'selected' : ''}>${t} (${t * PER_TIER} bodov)</option>`).join('')}</select></label>
    </div>
    <button class="adm-wide" data-adm="ssadd">${live ? '📡 Uložiť sezónu naživo' : '🧪 Uložiť na skúšku'}</button>
    <h3>Sezóny</h3>
    ${list.map(x => {
      const st = now < msOf(x.start) ? 'wait' : now < msOf(x.end) ? 'live' : 'done'
      const ups = (x.updates || []).map(id => escapeHtml((RELEASES.find(r => r.id === id) || { name: id }).name)).join(', ')
      return `<div class="adm-ev ${st}"><span><b>${escapeHtml(x.icon || '🌟')} ${escapeHtml(x.name)}</b> · ${x.tiers || 20} stupňov<br>
        <small>${fmt(new Date(x.start)).slice(0, -3)} → ${fmt(new Date(x.end)).slice(0, -3)}${ups ? ' · 🆕 ' + ups : ''}</small></span>
        <small>${st === 'wait' ? 'čaká' : st === 'live' ? 'beží' : 'skončila'}
        ${st !== 'done' ? `<button class="adm-x" data-adm="ssweek" data-id="${x.id}" title="Predĺžiť o týždeň">+1 týž.</button>` : ''}
        ${st === 'live' ? `<button class="adm-x" data-adm="ssstop" data-id="${x.id}">⏹ Ukončiť</button>` : ''}
        ${st === 'wait' ? `<button class="adm-x" data-adm="ssdel" data-id="${x.id}" title="Zmazať (updaty ostanú skryté)">✕</button>` : ''}</small></div>`
    }).join('') || '<p class="adm-small">Zatiaľ žiadna.</p>'}`
}

function addSeason() {
  const live = isAdminLogged()
  const src = getSource(live)
  const name = $('admSsName').value.trim()
  if (!name) return fail('❌ Napíš názov sezóny.')
  const when = $('admSsWhen').value
  const start = when === 'now' ? new Date() : when === 'at' ? new Date($('admSsStart').value) : new Date(parseInt(when.slice(1), 10))
  if (isNaN(start.getTime())) return fail('❌ Zlý dátum začiatku.')
  if (when === 'at' && start.getTime() <= Date.now()) return fail('❌ Začiatok už bol. Vyber čas v budúcnosti alebo „hneď“.')
  const end = plusWeeks(start, parseInt($('admSsWeeks').value, 10))
  const seasons = src.seasons || []
  const clash = seasons.find(x => msOf(x.start) < end.getTime() && start.getTime() < msOf(x.end))
  if (clash) return fail(`❌ V tom čase už je sezóna ${clash.icon || ''} ${clash.name}. Naraz môže bežať len jedna.`)
  const updates = [...document.querySelectorAll('.adm-ss-u:checked')].map(c => c.value)
  const season = { id: 's' + Date.now().toString(36), name, icon: $('admSsIcon').value, start: toSec(start), end: toSec(end), updates, tiers: parseInt($('admSsTiers').value, 10) }
  const releases = { ...src.releases }
  updates.forEach(id => { releases[id] = season.start })
  saveData({ seasons: seasons.concat(season), releases }, `${live ? '✅' : '🧪'} Sezóna ${season.icon} ${name} uložená — začne ${fmt(start).slice(0, -3)}${updates.length ? ` a vyjde ${updates.length} ${updates.length === 1 ? 'update' : updates.length < 5 ? 'updaty' : 'updatov'}` : ''}.`)
}

// Nezačatá sezóna sa zmaže a jej updaty ostanú skryté.
function deleteSeason(id) {
  const src = getSource(isAdminLogged())
  const x = (src.seasons || []).find(y => y.id === id)
  if (!x) return render()
  if (msOf(x.start) <= Date.now()) return fail('❌ Sezóna už začala — dá sa len ukončiť.')
  const releases = { ...src.releases }
  ;(x.updates || []).forEach(u => { if (releases[u] === x.start) delete releases[u] })
  saveData({ seasons: src.seasons.filter(y => y.id !== id), releases }, '🗑️ Sezóna zmazaná, jej updaty sú znova skryté.')
}

function stopSeason(id) {
  const src = getSource(isAdminLogged())
  saveData({ seasons: src.seasons.map(y => y.id === id ? { ...y, end: toSec(new Date()) } : y) }, '⏹ Sezóna ukončená.')
}

function seasonWeek(id) {
  const src = getSource(isAdminLogged())
  const x = src.seasons.find(y => y.id === id)
  if (!x) return render()
  const end = plusWeeks(new Date(x.end), 1)
  const clash = src.seasons.find(y => y.id !== id && msOf(y.start) < end.getTime() && msOf(x.start) < msOf(y.end))
  if (clash) return fail(`❌ Potom začína sezóna ${clash.icon || ''} ${clash.name}.`)
  saveData({ seasons: src.seasons.map(y => y.id === id ? { ...y, end: toSec(end) } : y) }, `⏳ Sezóna predĺžená do ${fmt(end).slice(0, -3)}.`)
}

function planRelease(id) {
  const input = $('admRel-' + id)
  const d = new Date(input ? input.value : '')
  if (isNaN(d.getTime())) return fail('❌ Zlý dátum.')
  if (d.getTime() <= Date.now()) return fail('❌ Čas už bol. Vyber čas v budúcnosti alebo daj 🚀 Vydať teraz.')
  const src = getSource(isAdminLogged())
  saveData({ releases: { ...src.releases, [id]: toSec(d) } }, `⏰ ${releaseLabel(id)} vyjde ${fmt(d).slice(0, -3)}.`)
}

function cancelRelease(id) {
  const src = getSource(isAdminLogged())
  if (src.releases[id] && msOf(src.releases[id]) <= Date.now()) return fail('❌ Tento update už vyšiel, nedá sa vrátiť.')
  const releases = { ...src.releases }
  delete releases[id]
  const hours = src.hours.map(h => h.release === id ? (({ release, ...rest }) => rest)(h) : h)
  saveData({ releases, hours }, '✕ Plán zrušený — ' + releaseLabel(id) + ' je znova skrytý.')
}

// Chybu ukáže bez prekreslenia, aby sa nestratil vyplnený formulár.
function fail(text) {
  const m = $('adminModal')
  let f = m.querySelector('.adm-flash.adm-top')
  if (!f) {
    f = document.createElement('div')
    f.className = 'adm-flash adm-top'
    m.querySelector('.adm-body').before(f)
  }
  f.textContent = text
  f.scrollIntoView({ block: 'nearest' })
}

// 🔁 Opakovanie každý týždeň — hodinka aj boss.
const repeatSelect = id => `<label class="adm-lbl">🔁 Opakovať
  <select id="${id}"><option value="1">len raz</option>${[2, 3, 4, 8].map(n => `<option value="${n}">každý týždeň, spolu ${n}×</option>`).join('')}</select></label>`

// O n týždňov neskôr v rovnakú hodinu (aj cez zmenu zimného/letného času).
function plusWeeks(t, n) {
  const d = new Date(t)
  d.setDate(d.getDate() + 7 * n)
  return d
}

async function addHappyHour() {
  const startNow = $('admHhNow').checked
  const startStr = startNow ? toSec(new Date()) : $('admHhStart').value + ':00'
  const start = new Date(startStr)
  const mins = parseInt($('admHhLen').value, 10)
  const bonuses = [...document.querySelectorAll('.adm-hh-b:checked')].map(c => c.value)
  const n = id => Math.max(0, parseInt($(id).value, 10) || 0)
  const gift = { coins: n('admHhGc'), diamonds: n('admHhGd'), event: n('admHhGe') }
  const hasGift = gift.coins || gift.diamonds || gift.event
  const msg = $('admHhMsg').value.split('\n').map(m => m.trim().slice(0, 120)).filter(Boolean).slice(0, 10).join('\n')
  if (isNaN(start.getTime())) { return fail('❌ Zadaj začiatok.') }
  const boss = $('admHhBoss').value
  if (!bonuses.length && !hasGift && !msg) { return fail('❌ Vyber bonus, darček alebo napíš správu.') }
  const end = new Date(start.getTime() + mins * 60000)
  const hour = { start: toSec(start), end: toSec(end), bonuses, mult: parseInt($('admHhMult').value, 10) }
  if (hasGift) hour.gift = gift
  if (msg) hour.msg = msg
  const code = $('admHhCode').value.toUpperCase().replace(/[\s-]/g, '').slice(0, 20)
  if (code && !/^[A-Z0-9ÁČĎÉÍĽĹŇÓÔŔŠŤÚÝŽ]+$/.test(code)) { return fail('❌ Kód môže mať len písmená a čísla.') }
  const add = [hour]
  // 🔥 finále: hodinka sa rozdelí na dve nadväzujúce časti, druhá s vyšším násobičom
  if ($('admHhFinal').checked) {
    const finMin = parseInt($('admHhFinalMin').value, 10)
    if (!bonuses.length) { return fail('❌ Finále potrebuje aspoň jeden bonus.') }
    if (finMin >= mins) { return fail('❌ Finále musí byť kratšie ako celá hodinka.') }
    const split = new Date(end.getTime() - finMin * 60000)
    hour.end = toSec(split)
    add.push({ start: hour.end, end: toSec(end), bonuses, mult: parseInt($('admHhFinalMult').value, 10), final: true })
  }
  // 🎟️ kód patrí poslednej časti (finále), takže sa ukáže a platí až vo finále
  if (code) Object.assign(add[add.length - 1], { code, codeItem: $('admHhItem').value })
  // 🚀 update sa vydá presne na začiatku finále
  const rel = $('admHhRelease').value
  let releases = null
  if (rel) {
    if (!$('admHhFinal').checked) { return fail('❌ Update sa vydáva vo finále — zaškrtni 🔥 Finále.') }
    add[add.length - 1].release = rel
    releases = { ...getSource(isAdminLogged()).releases, [rel]: add[add.length - 1].start }
  }
  const live = isAdminLogged()
  const weeks = parseInt($('admHhRepeat').value, 10)
  const hp = intOf('admHhBossHp', 100000)
  if (boss && !hp) return fail('❌ Zadaj bossovi životy.')
  const all = []
  let bosses = null
  for (let i = 0; i < weeks; i++) {
    // kód a update patria len prvej hodinke
    const copy = add.map(h => {
      const x = { ...h, start: toSec(plusWeeks(h.start, i)), end: toSec(plusWeeks(h.end, i)) }
      if (i) { delete x.code; delete x.codeItem; delete x.release }
      return x
    })
    if (boss) {
      bosses = await makeBoss(boss, hp, plusWeeks(start, i).getTime(), plusWeeks(end, i).getTime(), BOSSES[boss].reward, bosses)
      if (!bosses) return
      copy.forEach(h => { h.boss = bosses[bosses.length - 1].id })
    }
    all.push(...copy)
  }
  saveHappyHours(getSource(live).hours.concat(all), live ? `✅ Uložené naživo pre všetkých hráčov${weeks > 1 ? ` (${weeks} hodinky)`.replace(/(8) hodinky/, '$1 hodiniek') : ''}.` : '🧪 Uložené na skúšku — vidíš to len ty.', releases, bosses)
}

async function saveHappyHours(hours, okMsg, releases = null, bosses = null) {
  // staré (skončené pred viac ako dňom) vyhodíme, nech súbor nerastie
  const keep = hours.filter(h => new Date(h.end).getTime() > Date.now() - 86400000)
    .sort((a, b) => new Date(a.start) - new Date(b.start))
  // vydané updaty (releases) sa nikdy nemažú — bez nich by update hráčom znova zmizol
  return saveData({ hours: keep, ...(releases ? { releases } : {}), ...(bosses ? { bosses } : {}) }, okMsg)
}

// Uloží zmenenú časť živých dát (ostatné časti nechá tak). Vráti true, keď sa to podarilo.
async function saveData(changes, okMsg) {
  const live = isAdminLogged()
  if (busy) return false
  if (live && offset()) { fail('❌ Máš posunutý čas. Najprv ho vráť na skutočný (karta Čas).'); return false }
  if (live && !isLiveReady()) { fail('❌ Živé dáta sa ešte nenačítali. Skús to o chvíľu.'); return false } // inak by sme ich prepísali
  const { hours, releases, messages, codes, quests, bosses, boosts, seasons = [], timers = [], races = [], news = [], statsUntil = '' } = getSource(live)
  const body = { hours, releases, messages, codes, quests, bosses, boosts, seasons, timers, races, news, statsUntil, ...changes }
  busy = true
  try {
    if (live) await saveLive(body)
    else {
      const res = await fetch('admin/happy-hour', { method: 'POST', body: JSON.stringify(body, null, 2) })
      if (!res.ok) throw new Error(res.status)
      await reloadHappyHours()
    }
  } catch (err) {
    busy = false
    fail(!live ? '❌ Nepodarilo sa uložiť. Beží appka cez SPUSTIT.bat?'
      : err.code === 'permission-denied' ? '❌ Firebase zápis odmietol. Treba skontrolovať User UID v pravidlách (Firestore → Rules).'
      : '❌ Nepodarilo sa uložiť naživo. Skontroluj internet a či sa zmena neobjavila v zozname.')
    return false
  }
  busy = false
  flash = okMsg
  render()
  return true
}

// ---------- 💬 správy ----------

function msgsHtml() {
  const live = isAdminLogged()
  if (!live && !isLocal()) return loginHtml()
  const now = Date.now()
  const list = getSource(live).messages.slice().reverse()
  return `
    ${liveHead(live)}
    <textarea id="admMsgText" class="adm-textarea" rows="3" maxlength="200" placeholder="Ahojte! O 10 minút začína hodinka 🎉"></textarea>
    <label class="adm-final adm-now"><input type="checkbox" id="admMsgPin"> 📌 <b>Pripnúť</b> — bude svietiť, kým ju nezrušíš</label>
    <button class="adm-wide" data-adm="msgadd">${live ? '📡 Poslať všetkým' : '🧪 Poslať na skúšku'}</button>
    <p class="adm-small">Nepripnutá správa svieti 10 sekúnd a každý ju uvidí raz. Keď pošleš viac správ, ukážu sa po rade.
    Uvidia ju aj tí, čo otvoria appku do hodiny.</p>
    <h3>Poslané</h3>
    ${list.map(m => {
      const on = m.pin || now - msOf(m.at) < FRESH_MS
      return `<div class="adm-ev ${on ? 'live' : 'done'}"><span>${m.pin ? '📌 ' : ''}${escapeHtml(m.text)}</span>
        <small>${fmt(new Date(m.at)).slice(-8, -3)} <button class="adm-x" data-adm="msgdel" data-id="${escapeHtml(m.id)}" title="Zrušiť">✕</button></small></div>`
    }).join('') || '<p class="adm-small">Žiadne.</p>'}`
}

function addMessage() {
  const text = $('admMsgText').value.replace(/\s+/g, ' ').trim().slice(0, 200)
  if (!text) return fail('❌ Napíš správu.')
  const pin = $('admMsgPin').checked
  // staršie ako deň vyhodíme (pripnuté ostanú)
  const old = getSource(isAdminLogged()).messages.filter(m => m.pin || Date.now() - msOf(m.at) < 86400000)
  const id = 'm' + Date.now().toString(36)
  saveData({ messages: old.concat({ id, text, at: toSec(new Date()), pin }) }, pin ? '📌 Správa pripnutá.' : '💬 Správa odoslaná.')
}

// ---------- 🎟️ kódy ----------
// Do Firebase ide len hash, aby sa kód nedal prečítať. Jeho text si pamätá len
// zariadenie, na ktorom vznikol (adminCodeNames).

const codeNames = () => JSON.parse(localStorage.getItem('adminCodeNames') || '{}')

function rewardText(r) {
  const out = []
  if (r.coins) out.push(`🪙 ${r.coins}`)
  if (r.diamonds) out.push(`💎 ${r.diamonds}`)
  if (r.freezers) out.push(`❄️ ${r.freezers}`)
  ;(r.items || []).forEach(id => { const it = getAllItems().find(x => x.id === id); out.push('🎁 ' + escapeHtml(it ? it.name : id)) })
  return out.join(' · ')
}

// Políčka odmeny — rovnaké pre kódy aj questy.
function rewardInputs() {
  const items = getAllItems().filter(it => it.price !== 0)
  return `
    <div class="adm-sub">Odmena</div>
    <div class="adm-wallet">
      <label>🪙 Mince<input type="number" min="0" id="admRewC" value="0"></label>
      <label>💎 Diamanty<input type="number" min="0" id="admRewD" value="0"></label>
      <label>❄️ Zmrazovače<input type="number" min="0" id="admRewF" value="0"></label>
    </div>
    <div class="adm-row"><select id="admRewItem" class="adm-select"><option value="">— žiadna vec z obchodu —</option>
      ${items.map(it => `<option value="${it.id}">${it.type === 'icon' ? it.value + ' ' : ''}${escapeHtml(it.name)}${it.event ? ' (limitované)' : ''}</option>`).join('')}</select></div>`
}

const intOf = (id, max) => Math.max(0, Math.min(max, parseInt($(id).value, 10) || 0))
const readReward = () => ({ coins: intOf('admRewC', 100000), diamonds: intOf('admRewD', 100000), freezers: intOf('admRewF', 10), items: $('admRewItem').value ? [$('admRewItem').value] : [] })

function codesHtml() {
  const live = isAdminLogged()
  if (!live && !isLocal()) return loginHtml()
  const now = Date.now()
  const names = codeNames()
  const list = getSource(live).codes.slice().reverse()
  return `
    ${liveHead(live)}
    <div class="adm-row">
      <label class="adm-lbl">Kód <input type="text" id="admCode" maxlength="20" placeholder="napr. ZIMA2026" autocomplete="off" style="text-transform:uppercase"></label>
      <label class="adm-lbl">Platí
        <select id="admCodeLen"><option value="1">1 hodinu</option><option value="24" selected>1 deň</option><option value="72">3 dni</option>
        <option value="168">týždeň</option><option value="720">30 dní</option><option value="0">stále</option></select></label>
    </div>
    ${rewardInputs()}
    <button class="adm-wide" data-adm="codeadd">${live ? '📡 Vytvoriť kód pre všetkých' : '🧪 Vytvoriť na skúšku'}</button>
    <p class="adm-small">Hráč ho zadá v Obchod → Kódy, každý raz. Samotný kód sa hráčom neukáže — pošli ho v správe alebo inak.</p>
    <h3>Vytvorené</h3>
    ${list.map(c => {
      const over = c.until && now > msOf(c.until)
      return `<div class="adm-ev ${over ? 'done' : 'live'}"><span><b>${escapeHtml(names[c.hash] || 'kód z iného zariadenia')}</b><br>${rewardText(c.reward || {})}</span>
        <small>${over ? 'skončil' : c.until ? 'ešte ' + left(msOf(c.until) - now) : 'stále'} <button class="adm-x" data-adm="codedel" data-id="${escapeHtml(c.hash)}" title="Zrušiť">✕</button></small></div>`
    }).join('') || '<p class="adm-small">Žiadne.</p>'}`
}

async function addCode() {
  const code = normalizeCode($('admCode').value)
  const reward = readReward()
  const hrs = parseInt($('admCodeLen').value, 10)
  if (!/^[A-Z0-9ÁÄČĎÉÍĽĹŇÓÔŔŠŤÚÝŽ]{4,20}$/.test(code)) return fail('❌ Kód musí mať 4 až 20 písmen alebo číslic.')
  if (!rewardText(reward)) return fail('❌ Vyber aspoň jednu odmenu.')
  const hash = await sha256(code)
  const src = getSource(isAdminLogged())
  if (isBuiltInCode(hash) || src.codes.some(c => c.hash === hash) || src.hours.some(h => h.code === code)) return fail('❌ Taký kód už existuje. Vymysli iný.')
  const entry = { hash, reward }
  if (hrs) entry.until = toSec(new Date(Date.now() + hrs * 3600000))
  // kódy, čo skončili pred viac ako 30 dňami, vyhodíme
  const old = src.codes.filter(c => !c.until || Date.now() - msOf(c.until) < 30 * 86400000)
  localStorage.setItem('adminCodeNames', JSON.stringify({ ...codeNames(), [hash]: code }))
  saveData({ codes: old.concat(entry) }, `🎟️ Kód <b>${escapeHtml(code)}</b> je vytvorený.`)
}

// ---------- 🎯 questy ----------

function questsHtml() {
  const live = isAdminLogged()
  if (!live && !isLocal()) return loginHtml()
  const now = Date.now()
  const act = activeHappyHour()
  const list = getSource(live).quests.slice().reverse()
  return `
    ${liveHead(live)}
    <div class="adm-checks">
      <label><input type="radio" name="admQKind" value="me" checked> 🎯 Osobný (každý sám)</label>
      <label><input type="radio" name="admQKind" value="all"> 🌍 Globálny (všetci spolu)</label>
    </div>
    <div class="adm-row">
      <label class="adm-lbl">Čo treba robiť
        <select id="admQType">${Object.entries(QUEST_TYPES).map(([id, t]) => `<option value="${id}">${t.icon} ${t.name}</option>`).join('')}</select></label>
      <label class="adm-lbl">Koľko <input type="number" min="1" max="100000" id="admQTarget" value="10"></label>
      <label class="adm-lbl">Trvá
        <select id="admQLen">${act ? '<option value="hour">do konca hodinky</option>' : ''}
          <option value="15">15 min</option><option value="30">30 min</option><option value="60">1 hodinu</option>
          <option value="180">3 hodiny</option><option value="1440">1 deň</option><option value="4320">3 dni</option><option value="10080">týždeň</option></select></label>
    </div>
    ${rewardInputs()}
    <button class="adm-wide" data-adm="questadd">${live ? '📡 Spustiť quest všetkým' : '🧪 Spustiť na skúšku'}</button>
    <p class="adm-small">Začne hneď. Pri 🌍 globálnom dostane odmenu každý, kto pomohol aspoň jednou úlohou, a spoločný pásik sa obnovuje raz za minútu.</p>
    <h3>🎯 Cieľ týždňa</h3>
    <p class="adm-small">Spoločný quest „vyriešte úlohy“ na celý týždeň (pondelok 0:00 – nedeľa 23:59). Naplánuj ho aj na viac týždňov dopredu — začne sa sám.</p>
    <div class="adm-row">
      <label class="adm-lbl">Cieľ (úloh spolu) <input type="number" min="1" max="100000" id="admWkGoal" value="100"></label>
      <label class="adm-lbl">🪙 <input type="number" min="0" max="10000" id="admWkCoins" value="50"></label>
      <label class="adm-lbl">💎 <input type="number" min="0" max="1000" id="admWkDia" value="5"></label>
      <label class="adm-lbl">Koľko týždňov
        <select id="admWkN">${[1, 2, 3, 4, 6, 8].map(n => `<option value="${n}">${n}</option>`).join('')}</select></label>
    </div>
    <label class="adm-small"><input type="checkbox" id="admWkNow"> Začať už tento týždeň (inak od najbližšieho pondelka)</label>
    <button class="adm-wide" data-adm="weekadd">${live ? '📅 Naplánovať cieľ týždňa' : '🧪 Naplánovať na skúšku'}</button>
    <h3>Spustené</h3>
    ${list.map(q => {
      const on = now < msOf(q.end)
      const n = q.kind === 'all' ? ` · <b>${questCount(q)} / ${q.target}</b>` : ''
      const wait = now < msOf(q.start)
      const wk = q.week ? `📅 týždeň od ${fmt(new Date(q.start)).slice(0, -9)} · ` : ''
      return `<div class="adm-ev ${on && !wait ? 'live' : on ? 'wait' : 'done'}"><span>${q.kind === 'all' ? '🌍' : '🎯'} ${wk}${escapeHtml(questText(q))}${n}<br>${rewardText(q.reward || {})}</span>
        <small>${wait ? 'začne o ' + left(msOf(q.start) - now) : on ? 'ešte ' + left(msOf(q.end) - now) : 'skončil'} <button class="adm-x" data-adm="questdel" data-id="${escapeHtml(q.id)}" title="Zrušiť">✕</button></small></div>`
    }).join('') || '<p class="adm-small">Žiadne.</p>'}`
}

async function addQuest() {
  if (busy) return
  const live = isAdminLogged()
  const kind = document.querySelector('[name=admQKind]:checked').value
  const target = intOf('admQTarget', 100000)
  const reward = readReward()
  const len = $('admQLen').value
  if (!target) return fail('❌ Zadaj, koľko treba splniť.')
  if (!rewardText(reward)) return fail('❌ Vyber aspoň jednu odmenu.')
  const act = activeHappyHour()
  if (len === 'hour' && !act) return fail('❌ Hodinka už skončila, vyber iný čas.')
  if (live && offset()) return fail('❌ Máš posunutý čas. Najprv ho vráť na skutočný (karta Čas).')
  const now = Date.now()
  const end = len === 'hour' ? act.end : now + parseInt(len, 10) * 60000
  const q = { id: 'q' + now.toString(36), kind, type: $('admQType').value, target, start: toSec(new Date(now)), end: toSec(new Date(end)), reward }
  if (!live) q.test = true
  if (live && kind === 'all') {
    busy = true
    try { await createCount(q.id) } catch (err) {
      return fail(err.code === 'permission-denied'
        ? '❌ Globálny quest potrebuje nové pravidlá vo Firebase (Firestore → Rules).'
        : '❌ Nepodarilo sa vytvoriť počítadlo. Skontroluj internet.')
    } finally { busy = false }
  }
  const src = getSource(live).quests
  const old = src.filter(x => now - msOf(x.end) < KEEP_MS)
  if (live) src.filter(x => !old.includes(x) && x.kind === 'all').forEach(x => deleteCount(x.id).catch(() => {}))
  saveData({ quests: old.concat(q) }, kind === 'all' ? '🌍 Globálny quest beží!' : '🎯 Quest beží!')
}

// 🎯 cieľ týždňa = globálne questy na pondelok–nedeľu, aj viac týždňov dopredu
async function addWeeks() {
  if (busy) return
  const live = isAdminLogged()
  const target = intOf('admWkGoal', 100000)
  const reward = { coins: intOf('admWkCoins', 10000), diamonds: intOf('admWkDia', 1000) }
  if (!target) return fail('❌ Zadaj cieľ.')
  if (!reward.coins && !reward.diamonds) return fail('❌ Zadaj odmenu.')
  if (live && offset()) return fail('❌ Máš posunutý čas. Najprv ho vráť na skutočný (karta Čas).')
  const now = new Date()
  const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (now.getDay() + 6) % 7) // tento pondelok 0:00
  if (!$('admWkNow').checked) mon.setDate(mon.getDate() + 7)
  const src = getSource(live).quests
  const add = []
  for (let i = 0; i < parseInt($('admWkN').value, 10); i++) {
    const a = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 7 * i)
    const b = new Date(a.getFullYear(), a.getMonth(), a.getDate() + 7)
    const id = 'w' + a.getFullYear() + pad(a.getMonth() + 1) + pad(a.getDate())
    if (src.some(x => x.id === id)) continue // ten týždeň už má cieľ
    const q = { id, kind: 'all', type: 'any', target, start: toSec(i === 0 && a < now ? now : a), end: toSec(b), reward, week: true }
    if (!live) q.test = true
    add.push(q)
  }
  if (!add.length) return fail('❌ Tieto týždne už cieľ majú.')
  if (live) {
    busy = true
    try { for (const q of add) await createCount(q.id) } catch (err) {
      return fail(err.code === 'permission-denied' ? '❌ Firebase odmietol vytvoriť počítadlo (Firestore → Rules).' : '❌ Nepodarilo sa vytvoriť počítadlo. Skontroluj internet.')
    } finally { busy = false }
  }
  const nowMs = Date.now()
  saveData({ quests: src.filter(x => nowMs - msOf(x.end) < KEEP_MS).concat(add) },
    `📅 Cieľ týždňa naplánovaný: ${add.length} ${add.length === 1 ? 'týždeň' : add.length < 5 ? 'týždne' : 'týždňov'}, prvý od ${fmt(new Date(add[0].start)).slice(0, -9)}.`)
}

async function deleteQuest(id) {
  const live = isAdminLogged()
  const src = getSource(live).quests
  const q = src.find(x => x.id === id)
  if (await saveData({ quests: src.filter(x => x.id !== id) }, '🗑️ Quest zrušený.') && live && q && q.kind === 'all') deleteCount(id).catch(() => {})
}

// ---------- ⚔️ bossovia ----------

// Temný kráľ má byť oveľa ťažší ako drak → návrh životov podľa toho, koľko dostal posledný drak.
function kingHp() {
  const last = getSource(isAdminLogged()).bosses.filter(b => b.type === 'dragon' && msOf(b.start) <= Date.now())
    .sort((a, b) => msOf(a.start) - msOf(b.start)).pop()
  const dmg = last ? bossDamage(last) : 0
  return dmg >= 20 ? Math.round(dmg * 6 / 50) * 50 : BOSSES.king.hp
}

function weekendEnd(from) {
  const d = new Date(from)
  d.setDate(d.getDate() + (7 - d.getDay()) % 7) // najbližšia nedeľa (aj tá istá)
  d.setHours(18, 0, 0, 0) // potom začína nedeľná hodinka
  return d.getTime()
}

// Najbližší piatok 19:00 = koniec piatkovej hodinky.
function nextFriday() {
  const d = new Date()
  d.setDate(d.getDate() + (5 - d.getDay() + 7) % 7)
  d.setHours(19, 0, 0, 0)
  return d.getTime() > Date.now() ? d : plusWeeks(d, 1)
}

// Schopnosť a odmeny vybraného bossa.
function bossInfo(type) {
  const B = BOSSES[type]
  return [1, 0.5, 0.1].map(part => B.phase(part).text).filter((t, i, all) => all.indexOf(t) === i && (type !== 'kraken' || !i)).join('<br>') +
    '<br>🎁 ' + B.tiers.map(t => `od ${t.hits} ${t.hits === 1 ? 'úderu' : 'úderov'} ${t.share * 100} % odmeny${t.item ? ' + ikona' : ''}`).join(' · ')
}

function bossHtml() {
  const live = isAdminLogged()
  if (!live && !isLocal()) return loginHtml()
  const now = Date.now()
  const act = activeHappyHour()
  const list = getSource(live).bosses.slice().reverse()
  const R = BOSSES.king.reward
  return `
    ${liveHead(live)}
    <div class="adm-checks">${Object.entries(BOSSES).map(([t, B]) =>
      `<label><input type="radio" name="admBType" value="${t}" ${t === 'king' ? 'checked' : ''}> ${B.icon} ${B.name}</label>`).join('')}</div>
    <p class="adm-small" id="admBInfo">${bossInfo('king')}</p>
    <div class="adm-row">
      <label class="adm-lbl">❤️ Životy <input type="number" min="1" max="100000" id="admBHp" value="${kingHp()}"></label>
      <label class="adm-lbl">Trvá
        <select id="admBLen"><option value="weekend">do nedele 18:00</option>${act ? '<option value="hour">do konca hodinky</option>' : ''}
          <option value="30">30 min</option><option value="60">1 hodinu</option><option value="1440">1 deň</option></select></label>
    </div>
    <label class="adm-final adm-now"><input type="checkbox" id="admBNow"> ▶️ <b>Spustiť hneď</b> (čas začiatku sa nepoužije)</label>
    <div class="adm-row">
      <label class="adm-lbl">Začiatok <input type="datetime-local" id="admBStart" value="${toInput(nextFriday())}"></label>
      ${repeatSelect('admBRepeat')}
    </div>
    <div class="adm-sub">Najvyššia odmena (kto dal menej úderov, dostane z nej časť)</div>
    <div class="adm-wallet">
      <label>🪙 Mince<input type="number" min="0" id="admBC" value="${R.coins}"></label>
      <label>💎 Diamanty<input type="number" min="0" id="admBD" value="${R.diamonds}"></label>
    </div>
    <button class="adm-wide" data-adm="bossadd">${live ? '📡 Uložiť bossa pre všetkých' : '🧪 Spustiť na skúšku'}</button>
    <p class="adm-small">Úder = úloha bez chyby a nápovedy (1 až 3 ❤️ podľa obtiažnosti).<br>
    Bossa do hodinky (aj s kódom) pridáš na karte Hodinka.</p>
    <h3>Spustení a naplánovaní</h3>
    ${list.filter(b => BOSSES[b.type]).map(b => {
      const B = BOSSES[b.type], id = escapeHtml(b.id)
      const won = bossDead(b.id), over = won || now >= msOf(b.end)
      const st = won ? '💥 porazený' : over ? 'skončil' : now < msOf(b.start) ? 'začne ' + fmt(new Date(b.start)).slice(0, -3) : 'ešte ' + left(msOf(b.end) - now)
      return `<div class="adm-ev ${over ? 'done' : 'live'}"><span>${B.icon} <b>${B.name}</b> · ${st}<br>dostal ${bossDamage(b)} z ${b.hp} ❤️</span>
        <small>${over ? '' : `<input type="number" min="1" id="admBHp_${id}" class="adm-hp" value="${b.hp}"><button class="adm-x" data-adm="bosshp" data-id="${id}">Zmeniť ❤️</button>`}
        <button class="adm-x" data-adm="bossdel" data-id="${id}" title="Zrušiť">✕</button></small></div>`
    }).join('') || '<p class="adm-small">Žiadni.</p>'}`
}

// Vytvorí počítadlo a vráti nový zoznam bossov (nový je posledný), alebo null pri chybe.
// list = zoznam, do ktorého sa pridá (pri opakovaní už s predošlými).
async function makeBoss(type, hp, start, end, reward, list = null) {
  if (busy) return null
  const live = isAdminLogged()
  const now = Date.now()
  if (live && offset()) { fail('❌ Máš posunutý čas. Najprv ho vráť na skutočný (karta Čas).'); return null }
  if (live && !isLiveReady()) { fail('❌ Živé dáta sa ešte nenačítali. Skús to o chvíľu.'); return null }
  const src = list || getSource(live).bosses
  if (src.some(b => b.type === type && msOf(b.start) < end && msOf(b.end) > start && !bossDead(b.id))) {
    fail(`❌ ${BOSSES[type].name} v tom čase už je. Najprv ho zruš.`)
    return null
  }
  const b = { id: 'b' + now.toString(36) + Math.random().toString(36).slice(2, 6), type, hp, start: toSec(new Date(start)), end: toSec(new Date(end)), reward }
  if (!live) b.test = true
  else {
    busy = true
    try { await createCount(b.id) } catch (err) {
      fail(err.code === 'permission-denied'
        ? '❌ Boss potrebuje nové pravidlá vo Firebase (Firestore → Rules).'
        : '❌ Nepodarilo sa vytvoriť životy bossa. Skontroluj internet.')
      return null
    } finally { busy = false }
  }
  // skončených pred viac ako 7 dňami vyhodíme
  const old = src.filter(x => now - msOf(x.end) < KEEP_MS)
  if (live) src.filter(x => !old.includes(x)).forEach(x => deleteCount(x.id).catch(() => {}))
  return old.concat(b)
}

async function addBoss() {
  const type = document.querySelector('[name=admBType]:checked').value
  const hp = intOf('admBHp', 100000)
  const len = $('admBLen').value
  const reward = { coins: intOf('admBC', 100000), diamonds: intOf('admBD', 100000) }
  const act = activeHappyHour()
  if (!hp) return fail('❌ Zadaj životy.')
  if (len === 'hour' && !act) return fail('❌ Hodinka už skončila, vyber iný čas.')
  const now = Date.now()
  const start = $('admBNow').checked ? now : msOf($('admBStart').value)
  if (isNaN(start)) return fail('❌ Zadaj začiatok.')
  if (start < now - 60000) return fail('❌ Začiatok už prešiel, vyber neskorší čas.')
  if (len === 'hour' && start >= act.end) return fail('❌ Boss „do konca hodinky“ musí začať počas nej. Vyber iné trvanie.')
  const weeks = parseInt($('admBRepeat').value, 10)
  const endOf = from => len === 'hour' ? act.end : len === 'weekend' ? weekendEnd(from) : from + parseInt(len, 10) * 60000
  if (len === 'hour' && weeks > 1) return fail('❌ Opakovať sa dá len boss s iným trvaním ako „do konca hodinky“.')
  if (endOf(start) <= start) return fail('❌ Víkend vtedy už končí, vyber iný čas.')
  let bosses = null
  for (let i = 0; i < weeks; i++) {
    const from = plusWeeks(start, i).getTime()
    bosses = await makeBoss(type, hp, from, endOf(from), reward, bosses)
    if (!bosses) return
  }
  saveData({ bosses }, `${BOSSES[type].icon} ${BOSSES[type].name} ${start > now ? 'je naplánovaný' : 'prichádza'}${weeks > 1 ? ` (${weeks}×)` : ''}!`)
}

function setBossHp(id) {
  const hp = intOf('admBHp_' + id, 100000)
  if (!hp) return fail('❌ Zadaj životy.')
  saveData({ bosses: getSource(isAdminLogged()).bosses.map(b => b.id === id ? { ...b, hp } : b) }, '❤️ Životy zmenené.')
}

async function deleteBoss(id) {
  const live = isAdminLogged()
  const { hours, bosses } = getSource(live)
  // hodinka bez bossa → jej kód sa ukáže normálne vo finále
  const free = hours.map(h => {
    if (h.boss !== id) return h
    const copy = { ...h }
    delete copy.boss
    return copy
  })
  if (await saveData({ hours: free, bosses: bosses.filter(b => b.id !== id) }, '🗑️ Boss zrušený.') && live) deleteCount(id).catch(() => {})
}

// Prepnutie bossa predvyplní jeho životy, odmenu a trvanie.
// Spustiť hneď ↔ čas začiatku: zaškrtnuté políčko čas vypne (zošedne), zmena času políčko odškrtne.
const NOW_PAIRS = { admBStart: 'admBNow', admHhStart: 'admHhNow' }
function syncNow(id) {
  const box = $(NOW_PAIRS[id]), input = $(id)
  if (box && input) input.disabled = box.checked
}
document.addEventListener('input', e => {
  if (NOW_PAIRS[e.target.id]) $(NOW_PAIRS[e.target.id]).checked = false
})
document.addEventListener('change', e => {
  if (NOW_PAIRS[e.target.id]) $(NOW_PAIRS[e.target.id]).checked = false // vybral si čas → nespúšťať hneď
  const pair = Object.keys(NOW_PAIRS).find(k => NOW_PAIRS[k] === e.target.id)
  if (pair) syncNow(pair)
  if (e.target.id === 'admHhBoss' && e.target.value) $('admHhBossHp').value = BOSSES[e.target.value].hp
  if (e.target.name !== 'admBType') return
  const type = e.target.value, B = BOSSES[type]
  $('admBHp').value = type === 'king' ? kingHp() : B.hp
  $('admBC').value = B.reward.coins
  $('admBD').value = B.reward.diamonds
  $('admBInfo').innerHTML = bossInfo(type)
  const len = $('admBLen'), has = v => !!len.querySelector(`[value="${v}"]`)
  len.value = has(B.len) ? B.len : '60'
})

// ---------- ⚡ boosty ----------

function boostHtml() {
  const live = isAdminLogged()
  if (!live && !isLocal()) return loginHtml()
  const now = Date.now()
  const list = getSource(live).boosts.filter(b => BONUSES[b.bonus] && msOf(b.end) > now)
  return `
    ${liveHead(live)}
    <div class="adm-checks">${BOOST_KINDS.map(id =>
      `<label><input type="checkbox" class="adm-bo" value="${id}" ${id === 'coins' ? 'checked' : ''}> ${BONUSES[id].icon} ${BONUSES[id].label('N')}</label>`).join('')}</div>
    <div class="adm-row">
      <label class="adm-lbl">Násobič (N)
        <select id="admBoMult">${BOOST_MULTS.map(m => `<option value="${m}" ${m === 2 ? 'selected' : ''}>${String(m).replace('.', ',')}×</option>`).join('')}</select></label>
      <label class="adm-lbl">Trvá
        <select id="admBoLen"><option value="5">5 min</option><option value="10">10 min</option><option value="15" selected>15 min</option>
          <option value="30">30 min</option><option value="60">1 hodinu</option><option value="180">3 hodiny</option><option value="1440">1 deň</option>
          <option value="inf">♾️ kým ho nevypnem</option></select></label>
    </div>
    <button class="adm-wide" data-adm="boostadd">⚡ ${live ? 'Spustiť všetkým' : 'Spustiť na skúšku'}</button>
    <p class="adm-small">Začne hneď, aj bez šťastnej hodinky. Keď spustíš znova ten istý druh, nový nahradí starý.
    S hodinkou sa nenásobí, platí vyšší násobič.<br>
    Pri 1,5× sa polovica zaokrúhli náhodne: 1 minca dá raz 1, raz 2.</p>
    <h3>Bežia</h3>
    ${list.map(b => `<div class="adm-ev live"><span>${BONUSES[b.bonus].icon} ${boostLabel(b)}</span>
      <small>${b.inf ? '♾️ kým nevypneš' : 'do ' + fmt(new Date(b.end)).slice(-8, -3)} <button class="adm-x" data-adm="boostdel" data-id="${escapeHtml(b.id)}">⏹ Stop</button></small></div>`).join('') || '<p class="adm-small">Žiadne.</p>'}`
}

function addBoosts() {
  const kinds = [...document.querySelectorAll('.adm-bo:checked')].map(c => c.value)
  if (!kinds.length) return fail('❌ Vyber aspoň jeden boost.')
  const now = Date.now()
  const inf = $('admBoLen').value === 'inf' // ♾️ beží, kým ho admin nevypne (technicky rok)
  const start = toSec(new Date(now)), end = toSec(new Date(now + (inf ? 365 * 1440 : parseInt($('admBoLen').value, 10)) * 60000))
  const mult = parseFloat($('admBoMult').value)
  const rest = getSource(isAdminLogged()).boosts.filter(b => msOf(b.end) > now && !kinds.includes(b.bonus))
  saveData({ boosts: rest.concat(kinds.map(bonus => ({ id: bonus + now.toString(36), bonus, mult, start, end, ...(inf ? { inf: true } : {}) }))) },
    inf ? '⚡ Boost beží — vypneš ho tlačidlom ⏹ Stop.' : '⚡ Boost beží!')
}

// ---------- 🏁 živé preteky ----------

const RACE_LEVELS = { easy: ['🟢 Ľahká', 600, 1100], medium: ['🟡 Stredná', 1100, 1600], hard: ['🔴 Ťažká', 1600, 2200] }

function raceTabHtml() {
  const live = isAdminLogged()
  if (!live && !isLocal()) return loginHtml()
  const now = Date.now()
  const list = (getSource(live).races || []).filter(r => msOf(r.end) + 3 * 60000 > now)
  return `
    ${liveHead(live)}
    <p class="adm-small">Jedna náhodná úloha pre všetkých naraz. Kto ju vyrieši 1., 2., 3., dostane 💎, ostatní 🪙. Hráči uvidia červený pásik „🏁 Živé preteky!“ s tlačidlom ▶ Pretekať. Najlepšie počas hodinky.</p>
    <div class="adm-row">
      <label class="adm-lbl">Úloha <select id="admRLevel">${Object.entries(RACE_LEVELS).map(([id, l]) => `<option value="${id}" ${id === 'medium' ? 'selected' : ''}>${l[0]} (${l[1]}–${l[2]})</option>`).join('')}</select></label>
      <label class="adm-lbl">Trvá <select id="admRLen"><option value="3">3 min</option><option value="5" selected>5 min</option><option value="10">10 min</option><option value="15">15 min</option></select></label>
    </div>
    <div class="adm-row">
      <label class="adm-lbl">🥇 💎 <input type="number" id="admRP1" min="0" max="100" value="5"></label>
      <label class="adm-lbl">🥈 💎 <input type="number" id="admRP2" min="0" max="100" value="3"></label>
      <label class="adm-lbl">🥉 💎 <input type="number" id="admRP3" min="0" max="100" value="2"></label>
      <label class="adm-lbl">ostatní 🪙 <input type="number" id="admRRest" min="0" max="1000" value="20"></label>
    </div>
    <button class="adm-wide" data-adm="raceadd">🏁 ${live ? 'Spustiť preteky všetkým teraz' : 'Spustiť na skúšku'}</button>
    <h3>Preteky</h3>
    ${list.map(r => `<div class="adm-ev ${msOf(r.end) > now ? 'live' : 'done'}"><span>🏁 úloha ${r.rating} · 🥇${r.prizes[0]} 🥈${r.prizes[1]} 🥉${r.prizes[2]} 💎 · ostatní 🪙 ${r.rest}</span>
      <small>${msOf(r.end) > now ? 'ešte ' + left(msOf(r.end) - now) : 'skončili'} <button class="adm-x" data-adm="racedel" data-id="${escapeHtml(r.id)}">⏹ Zrušiť</button></small></div>`).join('') || '<p class="adm-small">Žiadne.</p>'}`
}

async function addRace() {
  if (busy) return
  const live = isAdminLogged()
  if (live && offset()) return fail('❌ Máš posunutý čas. Najprv ho vráť na skutočný (karta Čas).')
  const [, lo, hi] = RACE_LEVELS[$('admRLevel').value]
  const pool = (state.allPuzzles || []).filter(p => { const r = parseInt(p.rating, 10); return r >= lo && r <= hi && Array.isArray(p.moves) })
  if (!pool.length) return fail('❌ Úlohy sa ešte nenačítali. Skús o chvíľu.')
  const p = pool[Math.floor(Math.random() * pool.length)]
  const now = Date.now()
  const r = { id: 'r' + now.toString(36), fen: p.fen, moves: p.moves, rating: parseInt(p.rating, 10) || 0, theme: p.theme || '',
    start: toSec(new Date(now)), end: toSec(new Date(now + parseInt($('admRLen').value, 10) * 60000)),
    prizes: [intOf('admRP1', 100), intOf('admRP2', 100), intOf('admRP3', 100)], rest: intOf('admRRest', 1000) }
  if (!live) r.test = true
  if (live) {
    busy = true
    try { await createCount(r.id) } catch { return fail('❌ Nepodarilo sa vytvoriť počítadlo. Skontroluj internet.') } finally { busy = false }
  }
  const old = getSource(live).races || []
  if (live) old.forEach(x => deleteCount(x.id).catch(() => {}))
  saveData({ races: [r] }, `🏁 Preteky bežia! Úloha ${r.rating}, do ${fmt(new Date(r.end)).slice(-8, -3)}.`)
}

// ---------- 🗞️ noviny ----------

const NW_ICONS = ['📰', '🎉', '🐉', '🏛️', '🏆', '🎁', '⚔️', '🧩', '🌟', '📅', '🔥', '🎭', '💘', '🛠️']
let nwPuzzle = null // úloha pre náhľad aj vydanie (rovnaká)

function newsTabHtml() {
  const live = isAdminLogged()
  if (!live && !isLocal()) return loginHtml()
  const all = (getSource(live).news || []).slice().sort((a, b) => msOf(b.at) - msOf(a.at))
  const pub = newsPublished(all)
  const num = id => (pub.find(x => x.id === id) || {}).no
  const art = i => `<div class="adm-row">
      <label class="adm-lbl">Ikona <select id="admNwI${i}">${NW_ICONS.map(x => `<option>${x}</option>`).join('')}</select></label>
      <label class="adm-lbl">Nadpis článku ${i} <input id="admNwT${i}" maxlength="50" placeholder="${i === 1 ? 'Drak padol!' : 'nemusí byť'}"></label></div>
    <textarea id="admNwX${i}" class="adm-textarea" rows="2" maxlength="400" placeholder="Text článku ${i}…"></textarea>`
  return `
    ${liveHead(live)}
    <p class="adm-small">Napíš noviny, pozri si 👀 náhľad a vydaj ich. Číslo, dátum a „📅 Čo príde“ doplní hra sama.</p>
    <label class="adm-lbl">Hlavný titulok <input id="admNwHead" maxlength="60" placeholder="Exploring Masters je tu!"></label>
    <textarea id="admNwText" class="adm-textarea" rows="4" maxlength="1200" placeholder="Hlavný článok… (nový riadok = nový odsek)"></textarea>
    ${art(1)}${art(2)}${art(3)}
    <label class="adm-lbl">💡 Tip týždňa <input id="admNwTip" maxlength="160" placeholder="nemusí byť"></label>
    <div class="adm-row">
      <label class="adm-lbl">🧩 Úloha z novín <select id="admNwPuz"><option value="">bez úlohy</option>${Object.entries(RACE_LEVELS).map(([id, l]) => `<option value="${id}" ${id === 'medium' ? 'selected' : ''}>${l[0]}</option>`).join('')}</select></label>
      <label class="adm-lbl">Vyjdú <input type="datetime-local" id="admNwAt" value="${toInput(new Date())}"></label>
    </div>
    <div class="adm-quick"><button data-adm="nwquick" data-when="now">hneď</button><button data-adm="nwquick" data-when="5">piatok 18:00</button><button data-adm="nwquick" data-when="0">nedeľa 18:00</button></div>
    <button class="adm-wide" data-adm="nwprev">👀 Náhľad</button>
    <div id="admNwPrev"></div>
    <h3>Vydané a naplánované</h3>
    ${all.map(n => `<div class="adm-ev ${msOf(n.at) > Date.now() ? 'wait' : 'done'}"><span>🗞️ ${num(n.id) ? 'č. ' + num(n.id) + ' · ' : ''}${escapeHtml(n.head)}<br><small>${msOf(n.at) > Date.now() ? 'vyjde ' : 'vyšli '}${fmt(new Date(n.at)).slice(0, -3)}${n.puzzle ? ' · 🧩 úloha' : ''}</small></span>
      <small><button class="adm-x" data-adm="nwdel" data-id="${escapeHtml(n.id)}">✕</button></small></div>`).join('') || '<p class="adm-small">Zatiaľ žiadne.</p>'}`
}

function newsQuick(el) {
  const d = new Date()
  if (el.dataset.when !== 'now') {
    const want = parseInt(el.dataset.when, 10)
    d.setHours(18, 0, 0, 0)
    while (d.getDay() !== want || d <= new Date()) d.setDate(d.getDate() + 1)
  }
  $('admNwAt').value = toInput(d)
  $('admNwPrev').innerHTML = ''
}

function readNews() {
  const head = $('admNwHead').value.trim(), text = $('admNwText').value.trim()
  if (!head || !text) { fail('❌ Napíš hlavný titulok aj hlavný článok.'); return null }
  const at = new Date($('admNwAt').value)
  if (isNaN(at)) { fail('❌ Zlý čas vydania.'); return null }
  const items = [1, 2, 3].map(i => ({ icon: $('admNwI' + i).value, title: $('admNwT' + i).value.trim(), text: $('admNwX' + i).value.trim() })).filter(x => x.title && x.text)
  const lvl = $('admNwPuz').value
  let puzzle = null
  if (lvl) {
    if (!nwPuzzle || nwPuzzle.lvl !== lvl) {
      const [, lo, hi] = RACE_LEVELS[lvl]
      const pool = (state.allPuzzles || []).filter(p => { const r = parseInt(p.rating, 10); return r >= lo && r <= hi && Array.isArray(p.moves) })
      if (!pool.length) { fail('❌ Úlohy sa ešte nenačítali. Skús o chvíľu.'); return null }
      const p = pool[Math.floor(Math.random() * pool.length)]
      nwPuzzle = { lvl, fen: p.fen, moves: p.moves, rating: parseInt(p.rating, 10) || 0, theme: p.theme || '' }
    }
    const { lvl: _, ...pz } = nwPuzzle
    puzzle = pz
  }
  const now = Date.now()
  return { id: 'n' + now.toString(36), at: toSec(at.getTime() < now ? new Date(now) : at), head, text, items, tip: $('admNwTip').value.trim(), puzzle }
}

function newsPreview() {
  const n = readNews()
  if (!n) return
  const pub = newsPublished((getSource(isAdminLogged()).news || []).concat(n), msOf(n.at) + 1000)
  n.no = (pub.find(x => x.id === n.id) || {}).no
  $('admNwPrev').innerHTML = `<p class="adm-small">Takto ich uvidia hráči:</p>
    <div class="adm-nwprev">${paperHtml(n, { preview: true })}</div>
    ${n.puzzle ? '<button data-adm="nwreroll">🎲 Iná úloha</button>' : ''}
    <button class="adm-wide" data-adm="nwadd">✅ ${msOf(n.at) > Date.now() + 60000 ? 'Naplánovať na ' + fmt(new Date(n.at)).slice(0, -3) : isAdminLogged() ? 'Vydať všetkým' : 'Vydať na skúšku'}</button>`
}

function addNews() {
  const n = readNews()
  if (!n) return
  if (isAdminLogged() && offset()) return fail('❌ Máš posunutý čas. Najprv ho vráť na skutočný (karta Čas).')
  if (!isAdminLogged()) n.test = true
  const old = (getSource(isAdminLogged()).news || []).slice().sort((a, b) => msOf(a.at) - msOf(b.at)).slice(-19) // najviac 20 čísel
  nwPuzzle = null
  saveData({ news: old.concat(n) }, msOf(n.at) > Date.now() + 60000 ? `🗞️ Noviny naplánované na ${fmt(new Date(n.at)).slice(0, -3)}.` : '🗞️ Noviny vyšli!')
}

// ---------- ⏱️ timer ----------

function timerTabHtml() {
  const live = isAdminLogged()
  if (!live && !isLocal()) return loginHtml()
  const now = Date.now()
  const list = (getSource(live).timers || []).filter(t => msOf(t.at) + 5 * 60000 > now).sort((a, b) => msOf(a.at) - msOf(b.at))
  const def = new Date(now + 30 * 60000)
  return `
    ${liveHead(live)}
    <p class="adm-small">Odpočítavanie pre hráčov. Vyplň, pozri si 👀 náhľad a potom ho ✅ potvrď a vydaj.</p>
    <div class="adm-row">
      <label class="adm-lbl">Ikona <select id="admTIcon">${TIMER_ICONS.map(i => `<option>${i}</option>`).join('')}</select></label>
      <label class="adm-lbl">Text <input id="admTText" maxlength="60" value="Nový update o"></label>
    </div>
    <label class="adm-lbl">Kedy skončí <input type="datetime-local" id="admTAt" value="${toInput(def)}"></label>
    <div class="adm-quick">
      ${[[10, 'o 10 min'], [30, 'o 30 min'], [60, 'o 1 h'], [180, 'o 3 h']].map(([m, l]) => `<button data-adm="tquick" data-min="${m}">${l}</button>`).join('')}
      <button data-adm="tquick" data-day="today">dnes 18:00</button>
      <button data-adm="tquick" data-day="5">piatok 18:00</button>
      <button data-adm="tquick" data-day="0">nedeľa 18:00</button>
    </div>
    <label class="adm-lbl">Text po skončení <input id="admTDone" maxlength="60" value="Je to tu! 🎉"></label>
    <p class="adm-small">Kde sa ukáže:</p>
    <div class="adm-checks">${Object.entries(TIMER_PLACES).map(([id, p]) =>
      `<label><input type="radio" name="admTPlace" value="${id}" ${id === 'top' ? 'checked' : ''}> ${p.icon} <b>${p.name}</b> <small>— ${p.desc}</small></label>`).join('')}</div>
    <button class="adm-wide" data-adm="tprev">👀 Náhľad</button>
    <div id="admTPrev"></div>
    <h3>Bežia</h3>
    ${list.map(t => `<div class="adm-ev ${msOf(t.at) > now ? 'live' : 'done'}"><span>${escapeHtml(t.icon)} ${escapeHtml(t.text)} · ${TIMER_PLACES[t.place].icon} ${TIMER_PLACES[t.place].name}</span>
      <small>${msOf(t.at) > now ? 'do ' + fmt(new Date(t.at)).slice(0, -3) : 'skončil'} <button class="adm-x" data-adm="timerdel" data-id="${escapeHtml(t.id)}">⏹ Zrušiť</button></small></div>`).join('') || '<p class="adm-small">Žiadne.</p>'}`
}

function timerQuick(el) {
  const d = new Date()
  if (el.dataset.min) d.setTime(d.getTime() + parseInt(el.dataset.min, 10) * 60000)
  else {
    d.setHours(18, 0, 0, 0)
    if (el.dataset.day === 'today') { if (d <= new Date()) d.setDate(d.getDate() + 1) }
    else {
      const want = parseInt(el.dataset.day, 10)
      while (d.getDay() !== want || d <= new Date()) d.setDate(d.getDate() + 1)
    }
  }
  $('admTAt').value = toInput(d)
  $('admTPrev').innerHTML = ''
}

function readTimer() {
  const at = new Date($('admTAt').value)
  const text = $('admTText').value.trim(), now = Date.now()
  if (!text) { fail('❌ Napíš text timera.'); return null }
  if (isNaN(at) || at.getTime() < now + 10000) { fail('❌ Čas musí byť v budúcnosti.'); return null }
  if (at.getTime() > now + 30 * 86400000) { fail('❌ Najviac 30 dní dopredu.'); return null }
  return { id: 't' + now.toString(36), icon: $('admTIcon').value, text, done: $('admTDone').value.trim() || 'Je to tu! 🎉',
    at: toSec(at), place: document.querySelector('[name=admTPlace]:checked').value }
}

function timerShowPreview() {
  const t = readTimer()
  if (!t) return
  $('admTPrev').innerHTML = `
    <p class="adm-small">Takto to uvidia hráči:</p>
    <div class="adm-tprev p-${t.place}"><div class="tp-board"></div><div class="lt">${timerPreview(t)}</div></div>
    ${t.place === 'full' ? `<p class="adm-small">A poslednú minútu cez celú obrazovku:</p>
      <div class="adm-tprev"><div class="tp-full">${escapeHtml(t.icon)} ${escapeHtml(t.text)}<b>10</b></div></div>` : ''}
    <button class="adm-wide" data-adm="tadd">✅ Potvrdiť a vydať${isAdminLogged() ? ' všetkým' : ' na skúšku'}</button>`
}

function addTimer() {
  const t = readTimer()
  if (!t) return
  if (isAdminLogged() && offset()) return fail('❌ Máš posunutý čas. Najprv ho vráť na skutočný (karta Čas).')
  const now = Date.now()
  const keep = (getSource(isAdminLogged()).timers || []).filter(x => msOf(x.at) + 5 * 60000 > now)
  saveData({ timers: keep.concat(t) }, `⏱️ Timer vydaný — beží do ${fmt(new Date(t.at)).slice(0, -3)}.`)
}

// ---------- 📊 hráči ----------

let stats = null // posledné načítané dni
let statsErr = ''

function statsHtml() {
  if (!isAdminLogged()) return isLocal() ? loginHtml() + '<p class="adm-small">Počty hráčov vidí len prihlásený admin.</p>' : loginHtml()
  if (statsErr) return `<div class="adm-flash">${statsErr}</div><button class="adm-wide" data-adm="statsreload">🔄 Skúsiť znova</button>`
  if (!stats) return '<p class="adm-small">⏳ Načítavam…</p>'
  const max = Math.max(1, ...stats.map(d => d.players))
  const dayName = shift => {
    if (!shift) return 'dnes'
    if (shift === -1) return 'včera'
    const d = new Date()
    d.setDate(d.getDate() + shift)
    return ['ne', 'po', 'ut', 'st', 'št', 'pi', 'so'][d.getDay()] + ` ${d.getDate()}. ${d.getMonth() + 1}.`
  }
  // návrh kráľa: priemer úloh za celé dni s hráčmi × 2 dni víkendu
  const full = stats.filter(d => d.shift < 0 && d.players)
  const avg = full.reduce((a, d) => a + d.solves, 0) / (full.length || 1)
  const t = stats[0]
  return `
    <div class="adm-time-now">Dnes hrá <b>${t.players}</b> · vyriešené úlohy <b>${t.solves}</b></div>
    <h3>Posledných 7 dní</h3>
    ${stats.map(d => `<div class="adm-stat"><span>${dayName(d.shift)}</span><div><i style="width:${d.players / max * 100}%"></i></div><small>👤 ${d.players} · 🧩 ${d.solves}</small></div>`).join('')}
    <p class="adm-small">${full.length >= 2
      ? `👹 Tip: podľa týchto dní by mal mať Temný kráľ na víkend asi <b>${Math.max(50, Math.round(avg * 2 / 50) * 50)} ❤️</b>.`
      : '👹 Keď tu budú aspoň 2 celé dni, navrhnem ti životy pre Temného kráľa.'}</p>
    <button class="adm-wide" data-adm="statsreload">🔄 Obnoviť</button>
    <p class="adm-small">Bez mien, iba počty. Kto hrá na mobile aj na počítači, ráta sa dvakrát. Úlohy prichádzajú asi s 5-minútovým oneskorením. Hranie cez SPUSTIT.bat sa neráta.</p>
    ${reportsHtml()}`
}

// ---------- 🚩 nahlásené úlohy ----------
let reports = null
let reportsErr = ''

function reportsHtml() {
  const head = '<h3>🚩 Nahlásené úlohy</h3>'
  if (reportsErr) return `${head}<div class="adm-flash">${reportsErr}</div><button class="adm-wide" data-adm="repload">🔄 Skúsiť znova</button>`
  if (!reports) return `${head}<button class="adm-wide" data-adm="repload">📥 Načítať hlásenia</button>`
  return `${head}
    ${reports.map(r => `<div class="adm-ev"><span><b>${REASONS[r.reason] || escapeHtml(r.reason)}</b> · rating ${parseInt(r.rating, 10) || '?'} · ${escapeHtml(fmt(new Date(r.at)).slice(0, -3))}
      ${r.note ? `<br>„${escapeHtml(r.note)}“` : ''}
      <br><small>${escapeHtml(r.fen)}<br>riešenie: ${escapeHtml(r.moves)}</small>
      <br><a href="https://lichess.org/analysis/standard/${encodeURIComponent(String(r.fen).replace(/ /g, '_'))}" target="_blank" rel="noopener">🔍 Otvoriť v analýze</a></span>
      <small><button class="adm-x" data-adm="repdel" data-id="${escapeHtml(r.id)}">✕ Vybavené</button></small></div>`).join('') || '<p class="adm-small">Žiadne hlásenia. 🎉</p>'}
    <button class="adm-wide" data-adm="repload">🔄 Obnoviť hlásenia</button>`
}

async function loadReports() {
  if (!isAdminLogged()) return
  reportsErr = ''
  try { reports = await listReports() } catch (err) {
    reportsErr = err.code === 'permission-denied' ? '❌ Hlásenia potrebujú nové pravidlá vo Firebase (reports).' : '❌ Nepodarilo sa načítať. Skontroluj internet.'
  }
  render()
}

async function removeReport(id) {
  try { await deleteReport(id); reports = (reports || []).filter(r => r.id !== id); flash = '✅ Hlásenie vybavené.' } catch { flash = '❌ Nepodarilo sa zmazať.' }
  render()
}

async function loadStats() {
  if (!isAdminLogged()) return
  stats = null
  statsErr = ''
  if (tab === 'stats') render()
  try {
    await prepareStats()
    stats = await readStats(7)
  } catch { statsErr = '❌ Počty sa nepodarilo načítať. Skontroluj internet.' }
  if (tab === 'stats') render()
}

// Hráči nesmú počítadlá vytvárať, preto ich admin pripraví na 60 dní dopredu.
let preparing = null
function prepareStats() {
  preparing = preparing || doPrepare().finally(() => { preparing = null })
  return preparing
}

async function doPrepare() {
  if (!isAdminLogged() || !isLiveReady() || offset()) return
  const until = getSource(true).statsUntil || ''
  if (until >= dayKey(SDAYS / 2)) return // ešte je zásoba aspoň na mesiac
  const days = Array.from({ length: SDAYS + 1 }, (_, i) => dayKey(i)).filter(d => d > until)
  // už existujúce (nenulové) počítadlo nesmieme vynulovať
  await Promise.all(days.flatMap(statIds).map(async id => { if (!await getCount(id)) await createCount(id) }))
  await saveLive({ ...getSource(true), statsUntil: days[days.length - 1] })
}

// Stačí otvoriť panel ako prihlásený a počítadlá sa pripravia samé.
function statsKeepAlive() {
  if (!isLiveReady()) { setTimeout(statsKeepAlive, 3000); return } // živé dáta ešte neprišli
  prepareStats().catch(() => {})
  prepareSilvester().catch(() => {})
}

// 🎆 počítadlo kvapiek pre silvestrovský ohňostroj — hráči ho nevedia vytvoriť sami
let silvReady = false
async function prepareSilvester() {
  if (silvReady || !isAdminLogged() || Date.now() >= new Date(NEW_YEAR).getTime()) return
  if (!await getCount(SILV_COUNTER)) await createCount(SILV_COUNTER) // existujúce kvapky nevynulujeme
  silvReady = true
}
