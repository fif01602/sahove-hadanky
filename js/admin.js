// 🛠️ ADMIN PANEL — nástroje na testovanie. Funguje LEN na localhoste (SPUSTIT.bat),
// na webe sa tlačidlo ani okno vôbec neukážu. Mení len dáta v tomto prehliadači.
//  • Čas: posun času (appka „myslí“, že je iný dátum) — viď js/admin-time.js
//  • Peňaženka: mince, 💎, 🎁, 🏆, 💝, lístky, zmrazovače
//  • Veci z obchodu, úspechy, resety eventov, prehľad eventov
//  • 🎉 Šťastná hodinka: naplánuje hodinku do happy-hour.json (uloží lokálny server, potom push)
// Otvorenie: Menu → 🛠️ Admin, alebo Ctrl + Shift + A.

import { state, saveAll } from './state.js'
import { CALENDAR } from './event-calendar.js'
import { getAllItems } from './shop.js'
import { ACHIEVEMENTS } from './achievements.js'
import { BONUSES, MULTS, getRemoteHours, getRemoteReleases, reloadHappyHours, activeHappyHour, describeHour } from './happy-hour.js'
import { RELEASES, isReleased } from './releases.js'

const $ = id => document.getElementById(id)
const isLocal = () => location.hostname === 'localhost' || location.hostname === '127.0.0.1'
const RealDate = window.__adminRealDate || Date
const offset = () => parseInt(localStorage.getItem('adminTimeOffset'), 10) || 0

let tab = 'time'
let flash = ''
let itemFilter = 'event'
let tick = null

export function initAdmin() {
  if (!isLocal()) return
  const btn = $('adminBtn')
  if (btn) btn.style.display = ''
  $('adminModal').addEventListener('click', onClick)
  document.addEventListener('keydown', e => {
    if (e.ctrlKey && e.shiftKey && (e.key === 'A' || e.key === 'a')) { e.preventDefault(); openAdmin() }
    if (e.key === 'Escape' && $('adminModal').classList.contains('open')) closeAdmin()
  })
  if (offset()) showTimeBadge()
}

export function openAdmin() {
  if (!isLocal()) return
  $('adminModal').classList.add('open')
  $('adminBackdrop').classList.add('open')
  render()
  clearInterval(tick)
  tick = setInterval(() => { if (tab === 'time' || tab === 'events') render() }, 1000)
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
  if (a === 'tab') { tab = el.dataset.tab; return render() }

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

  if (a === 'hhadd') return addHappyHour()
  if (a === 'hhdel') return saveHappyHours(getRemoteHours().filter((_, i) => i !== parseInt(el.dataset.i, 10)), '🗑️ Hodinka zmazaná.')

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
  const tabs = [['time', '⏰ Čas'], ['wallet', '💰 Peňaženka'], ['items', '🎁 Veci'], ['ach', '🏅 Úspechy'], ['reset', '🔄 Reset'], ['events', '📋 Eventy'], ['happy', '🎉 Hodinka']]
  const focused = document.activeElement && document.activeElement.id
  // počas písania do políčka neprekresľuj (odpočet by zmazal rozpísaný text)
  if (focused && focused.startsWith('adm') && (tab === 'time' || tab === 'events')) return
  $('adminModal').innerHTML = `
    <div class="adm-head">
      <h2>🛠️ Admin panel</h2>
      <button class="adm-close" data-adm="close" title="Zavrieť">✕</button>
    </div>
    <p class="adm-note">Len pre teba (localhost). Mení iba dáta v tomto prehliadači — ostatných hráčov sa to netýka.</p>
    <div class="adm-tabs">${tabs.map(([id, l]) => `<button class="${tab === id ? 'active' : ''}" data-adm="tab" data-tab="${id}">${l}</button>`).join('')}</div>
    ${flash ? `<div class="adm-flash">${flash}</div>` : ''}
    <div class="adm-body">${tabHtml()}</div>`
}

function tabHtml() {
  if (tab === 'time') return timeHtml()
  if (tab === 'wallet') return walletHtml()
  if (tab === 'items') return itemsHtml()
  if (tab === 'ach') return achHtml()
  if (tab === 'reset') return resetHtml()
  if (tab === 'happy') return happyHtml()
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

function happyHtml() {
  const now = Date.now()
  const start = new Date(Math.ceil((now + 10 * 60000) / (5 * 60000)) * 5 * 60000) // o ~10 min, zaokrúhlené na 5 min
  const act = activeHappyHour()
  const list = getRemoteHours()
  return `
    <p class="adm-small">Hodinku uloží lokálny server do <b>happy-hour.json</b>. Potom ju treba <b>pushnúť</b> na web —
    hráčom sa spustí do pár minút. Preto ju naplánuj aspoň ~10 minút dopredu.</p>
    <div class="adm-time-now ${act ? 'shifted' : ''}">${act
      ? `🎉 Práve beží: <b>${act.list.map(h => describeHour(h) || '📢 ' + escapeHtml(h.msgs.join(' / '))).join(' + ')}</b>`
      : 'Teraz nebeží žiadna hodinka.'}
      <div class="adm-small">Pravidelná: každý piatok a nedeľu 18:00–19:00 (🪙 2× mince · 🎁 2× eventová mena)</div></div>

    <h3>Nová hodinka / oznam</h3>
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
        ${RELEASES.filter(r => !getRemoteReleases()[r.id]).map(r => `<option value="${r.id}">${r.name}</option>`).join('')}
      </select>
    </div>
    ${Object.keys(getRemoteReleases()).length ? `<p class="adm-small">Naplánované / vydané: ${Object.entries(getRemoteReleases()).map(([id, t]) =>
      `${escapeHtml((RELEASES.find(r => r.id === id) || { name: id }).name)} — ${fmt(new Date(t)).slice(0, -3)} ${isReleased(id) ? '✅' : '⏳'}`).join(' · ')}</p>` : ''}
    <div class="adm-sub">🎟️ Kód na limitovanú vec — ukáže sa <b>až vo 🔥 finále</b> (bez finále po prečítaní správ) a platí len kým beží</div>
    <div class="adm-row">
      <input type="text" id="admHhCode" maxlength="20" placeholder="napr. HODINKA5X (nepovinné)" style="text-transform:uppercase">
      <select id="admHhItem" class="adm-select">${getAllItems().filter(it => it.event === 'happyhour').map(it =>
        `<option value="${it.id}">${it.type === 'icon' ? it.value + ' ' : ''}${it.name}</option>`).join('')}</select>
    </div>
    <button class="adm-wide" data-adm="hhadd">➕ Pridať</button>

    <h3>Naplánované v súbore</h3>
    ${list.length ? list.map((h, i) => {
      const s = new Date(h.start).getTime(), e = new Date(h.end).getTime()
      const st = now < s ? 'čaká' : now < e ? 'beží' : 'skončila'
      return `<div class="adm-ev ${st === 'beží' ? 'live' : st === 'čaká' ? 'wait' : 'done'}">
        <span>${fmt(new Date(s)).slice(0, -3)} → ${fmt(new Date(e)).slice(-8, -3)}<br>
        ${h.final ? '🔥 finále · ' : ''}${describeHour(h) || '📢 oznam'}${h.code ? ` · 🎟️ <b>${escapeHtml(h.code)}</b>` : ''} ${h.msg ? h.msg.split('\n').map(m => `<i>„${escapeHtml(m)}“</i>`).join(' ') : ''}</span>
        <small>${st} <button class="adm-x" data-adm="hhdel" data-i="${i}" title="Zmazať">✕</button></small></div>`
    }).join('') : '<p class="adm-small">Žiadne.</p>'}`
}

function escapeHtml(t) {
  return String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

function addHappyHour() {
  const startStr = $('admHhStart').value
  const start = new Date(startStr)
  const mins = parseInt($('admHhLen').value, 10)
  const bonuses = [...document.querySelectorAll('.adm-hh-b:checked')].map(c => c.value)
  const n = id => Math.max(0, parseInt($(id).value, 10) || 0)
  const gift = { coins: n('admHhGc'), diamonds: n('admHhGd'), event: n('admHhGe') }
  const hasGift = gift.coins || gift.diamonds || gift.event
  const msg = $('admHhMsg').value.split('\n').map(m => m.trim().slice(0, 120)).filter(Boolean).slice(0, 10).join('\n')
  if (!startStr || isNaN(start.getTime())) { flash = '❌ Zadaj začiatok.'; return render() }
  if (!bonuses.length && !hasGift && !msg) { flash = '❌ Vyber bonus, darček alebo napíš správu.'; return render() }
  const end = new Date(start.getTime() + mins * 60000)
  const hour = { start: toInput(start) + ':00', end: toInput(end) + ':00', bonuses, mult: parseInt($('admHhMult').value, 10) }
  if (hasGift) hour.gift = gift
  if (msg) hour.msg = msg
  const code = $('admHhCode').value.toUpperCase().replace(/[\s-]/g, '').slice(0, 20)
  if (code && !/^[A-Z0-9ÁČĎÉÍĽĹŇÓÔŔŠŤÚÝŽ]+$/.test(code)) { flash = '❌ Kód môže mať len písmená a čísla.'; return render() }
  const add = [hour]
  // 🔥 finále: hodinka sa rozdelí na dve nadväzujúce časti, druhá s vyšším násobičom
  if ($('admHhFinal').checked) {
    const finMin = parseInt($('admHhFinalMin').value, 10)
    if (!bonuses.length) { flash = '❌ Finále potrebuje aspoň jeden bonus.'; return render() }
    if (finMin >= mins) { flash = '❌ Finále musí byť kratšie ako celá hodinka.'; return render() }
    const split = new Date(end.getTime() - finMin * 60000)
    hour.end = toInput(split) + ':00'
    add.push({ start: hour.end, end: toInput(end) + ':00', bonuses, mult: parseInt($('admHhFinalMult').value, 10), final: true })
  }
  // 🎟️ kód patrí poslednej časti (finále), takže sa ukáže a platí až vo finále
  if (code) Object.assign(add[add.length - 1], { code, codeItem: $('admHhItem').value })
  // 🚀 update sa vydá presne na začiatku finále
  const rel = $('admHhRelease').value
  let releases = null
  if (rel) {
    if (!$('admHhFinal').checked) { flash = '❌ Update sa vydáva vo finále — zaškrtni 🔥 Finále.'; return render() }
    add[add.length - 1].release = rel
    releases = { ...getRemoteReleases(), [rel]: add[add.length - 1].start }
  }
  saveHappyHours(getRemoteHours().concat(add), '✅ Uložené do happy-hour.json. Teraz napíš Claudovi „pushni“, aby sa to dostalo na web.', releases)
}

async function saveHappyHours(hours, okMsg, releases = null) {
  // staré (skončené pred viac ako dňom) vyhodíme, nech súbor nerastie
  const keep = hours.filter(h => new Date(h.end).getTime() > Date.now() - 86400000)
    .sort((a, b) => new Date(a.start) - new Date(b.start))
  try {
    // vydané updaty (releases) sa nikdy nemažú — bez nich by update hráčom znova zmizol
    const body = { hours: keep, releases: releases || getRemoteReleases() }
    const res = await fetch('admin/happy-hour', { method: 'POST', body: JSON.stringify(body, null, 2) })
    if (!res.ok) throw new Error(res.status)
    await reloadHappyHours()
    flash = okMsg
  } catch {
    flash = '❌ Nepodarilo sa uložiť. Beží appka cez SPUSTIT.bat? (Ak si server spustil pred touto zmenou, zavri jeho okno a spusti SPUSTIT.bat znova.)'
  }
  render()
}
