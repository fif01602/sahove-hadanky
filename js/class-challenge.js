// 🏫 TRIEDNA VÝZVA — spoločný cieľ pre celú triedu, bez servera.
// Učiteľ vytvorí výzvu (typ, cieľ, termín) a pošle triede odkaz ?trieda=J.…  (prihlásenie).
// Žiak sa prihlási menom; odvtedy sa mu do výzvy samé počítajú veci z bežnej hry
// (úlohy, téma, bez chyby, denné výzvy, Rush, turnaj, výhry nad súpermi) — až do termínu.
// Žiak kedykoľvek pošle učiteľovi kód svojho príspevku (T…), učiteľ kódy vloží a vidí súčet.
// Učiteľ pošle triede odkaz so stavom ?trieda=S.… — žiaci uvidia spoločný progres
// (a nový cieľ/termín, ak ich učiteľ zmenil). Pri splnení cieľa dostane každý žiak odmenu.

import { state, saveAll } from './state.js'
import { addCoins } from './coins.js'
import { launchConfetti } from './confetti.js'
import { soundAchievement } from './audio.js'
import { PUZZLE_THEMES } from './puzzle-filters.js'
import { giveCard } from './album.js'

export const CLASS_RELEASE = '2026-12-13T10:00:00' // miestny čas
const SITE_URL = 'https://fif01602.github.io/sahove-hadanky/'
const GOAL_COINS = 30
const NAME_MAX = 40

export const TYPES = {
  u: { icon: '🧩', name: 'Úlohy', unit: 'úloh', desc: 'každá vyriešená úloha' },
  t: { icon: '🎯', name: 'Téma', unit: 'úloh', desc: 'úlohy s vybranou témou' },
  b: { icon: '⭐', name: 'Bez chyby', unit: 'úloh', desc: 'úlohy bez chyby a bez nápovedy' },
  d: { icon: '📅', name: 'Denná výzva', unit: 'denných výziev', desc: 'dokončené denné výzvy' },
  r: { icon: '⚡', name: 'Puzzle Rush', unit: 'bodov', desc: 'body z Puzzle Rush' },
  k: { icon: '🏆', name: 'Týždenný turnaj', unit: 'bodov', desc: 'body z Týždenného turnaja' },
  s: { icon: '🤖', name: 'Súperi', unit: 'výhier', desc: 'výhry nad počítačovými súpermi' },
}

const $ = id => document.getElementById(id)
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const cleanName = (s, max) => String(s || '').replace(/_/g, ' ').replace(/[^\p{L}\p{N} \-–.,!?()]/gu, '').replace(/\s+/g, ' ').trim().slice(0, max)
const pad = n => String(n).padStart(2, '0')

let screen = 'home'   // home | join | status | create | detail
let pendingJoin = null
let statusInfo = null
let openId = null
let flash = ''
let pendingDelete = null

// ---------- vydanie ----------

export function isClassReleased() {
  const local = location.hostname === 'localhost' || location.hostname === '127.0.0.1'
  if (local) {
    const p = new URLSearchParams(location.search).get('triedy')
    if (p === '1') localStorage.setItem('classPreview', '1')
    if (p === '0') localStorage.removeItem('classPreview')
  }
  return Date.now() >= new Date(CLASS_RELEASE).getTime() || (local && localStorage.getItem('classPreview') === '1')
}

export function updateClassButton() {
  const b = $('classBtn')
  if (b) b.style.display = isClassReleased() ? '' : 'none'
}

// ---------- dátumy ----------

const ymd = d => `${pad(d.getFullYear() % 100)}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
const fromYmd = s => new Date(2000 + +s.slice(0, 2), +s.slice(2, 4) - 1, +s.slice(4, 6))
const endOf = s => { const d = fromYmd(s); d.setHours(23, 59, 59, 999); return d.getTime() }
const dateLabel = s => { const d = fromYmd(s); return `${d.getDate()}. ${d.getMonth() + 1}. ${d.getFullYear()}` }
const isActive = c => Date.now() <= endOf(c.deadline)
function daysLeft(c) {
  const ms = endOf(c.deadline) - Date.now()
  if (ms < 0) return 'skončila'
  const d = Math.floor(ms / 86400000)
  return d ? `ešte ${d} ${d === 1 ? 'deň' : d < 5 ? 'dni' : 'dní'}` : 'posledný deň'
}

// ---------- kódy ----------

function hash36(str, len) {
  let h = 2166136261
  for (const c of str) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) }
  return (h >>> 0).toString(36).padStart(7, '0').slice(-len)
}

// prihlásenie: J.<id>.<typ>.<téma|->.<cieľ>.<termín>.<kontrola>.<názov>
function joinCode(c) {
  const body = `${c.id}.${c.type}.${c.theme || '-'}.${c.target.toString(36)}.${c.deadline}`
  return `J.${body}.${hash36('trieda|' + body + '|' + c.name, 3)}.${encodeURIComponent(c.name)}`
}

function decodeJoin(code) {
  const m = /^J\.([0-9a-z]{6})\.([utbdrks])\.([A-Za-z0-9]+|-)\.([0-9a-z]{1,5})\.(\d{6})\.([0-9a-z]{3})\.(.{1,200})$/.exec(code)
  if (!m) return null
  let name
  try { name = decodeURIComponent(m[7]) } catch { return null }
  const body = `${m[1]}.${m[2]}.${m[3]}.${m[4]}.${m[5]}`
  if (hash36('trieda|' + body + '|' + name, 3) !== m[6]) return null
  if (m[2] === 't' && !PUZZLE_THEMES[m[3]]) return null
  return { id: m[1], type: m[2], theme: m[3] === '-' ? '' : m[3], target: parseInt(m[4], 36), deadline: m[5], name: cleanName(name, NAME_MAX) }
}

// stav triedy od učiteľa: S.<id>.<súčet>.<cieľ>.<termín>.<kontrola>
function statusCode(c, total) {
  const body = `${c.id}.${total.toString(36)}.${c.target.toString(36)}.${c.deadline}`
  return `S.${body}.${hash36('stav|' + body, 3)}`
}

function decodeStatus(code) {
  const m = /^S\.([0-9a-z]{6})\.([0-9a-z]{1,6})\.([0-9a-z]{1,5})\.(\d{6})\.([0-9a-z]{3})$/.exec(code)
  if (!m) return null
  const body = `${m[1]}.${m[2]}.${m[3]}.${m[4]}`
  if (hash36('stav|' + body, 3) !== m[5]) return null
  return { id: m[1], total: parseInt(m[2], 36), target: parseInt(m[3], 36), deadline: m[4] }
}

// príspevok žiaka: T<id>.<počet>.<kontrola>.<meno_s_podčiarkovníkmi>
function progressCode(j) {
  const n = j.count.toString(36)
  return `T${j.id}.${n}.${hash36(`prispevok|${j.id}|${n}|${j.student}`, 3)}.${j.student.replace(/ /g, '_')}`
}

function decodeProgress(code) {
  const m = /^T([0-9a-z]{6})\.([0-9a-z]{1,5})\.([0-9a-z]{3})\.(\S{1,40})$/.exec(code)
  if (!m) return null
  const name = m[4].replace(/_/g, ' ')
  if (hash36(`prispevok|${m[1]}|${m[2]}|${name}`, 3) !== m[3]) return null
  return { id: m[1], count: parseInt(m[2], 36), name }
}

const describe = c => c.type === 't' ? `${TYPES.t.icon} Téma: ${PUZZLE_THEMES[c.theme] || c.theme}` : `${TYPES[c.type].icon} ${TYPES[c.type].name}`
const goalText = c => `${c.target} ${TYPES[c.type].unit}`

// ---------- počítanie z hry (volajú iné moduly) ----------

// kind: 'solve' {theme, clean} | 'daily' | 'rush' | 'tourney' {score} | 'rival_win'
export function classTrack(kind, data = {}) {
  if (!state.classJoined.length || !isClassReleased()) return
  const now = Date.now()
  let changed = false
  for (const j of state.classJoined) {
    if (now < j.joinedAt || now > endOf(j.deadline)) continue
    let add = 0
    if (kind === 'solve') {
      if (j.type === 'u') add = 1
      else if (j.type === 'b' && data.clean) add = 1
      else if (j.type === 't' && (data.theme || '').split(' ').includes(j.theme)) add = 1
    }
    else if (kind === 'daily' && j.type === 'd') add = 1
    else if (kind === 'rush' && j.type === 'r') add = 1
    else if (kind === 'tourney' && j.type === 'k') add = data.score || 0
    else if (kind === 'rival_win' && j.type === 's') add = 1
    if (add) { j.count += add; changed = true }
  }
  if (changed) saveAll()
}

// ---------- otvorenie ----------

export function openClass() {
  if (!isClassReleased()) return
  screen = 'home'
  show()
}

function show() {
  pendingDelete = null
  $('classModal').classList.add('open')
  $('classBackdrop').classList.add('open')
  render()
}

export function closeClass() {
  $('classModal').classList.remove('open')
  $('classBackdrop').classList.remove('open')
  flash = ''
}

// Zavolá main.js po načítaní stránky — ?trieda=J… (prihlásenie) alebo ?trieda=S… (stav triedy).
export function checkClassLink() {
  const code = new URLSearchParams(location.search).get('trieda')
  if (!code || !isClassReleased()) return
  const url = new URL(location.href)
  url.searchParams.delete('trieda')
  history.replaceState(null, '', url)
  if (code.startsWith('J.')) {
    const c = decodeJoin(code)
    if (!c) { flash = '⚠️ Odkaz na triednu výzvu je poškodený. Popros učiteľa o nový.'; screen = 'home'; return show() }
    if (state.classJoined.some(j => j.id === c.id)) { flash = `✅ Do výzvy <b>${esc(c.name)}</b> si už prihlásený.`; screen = 'home'; return show() }
    pendingJoin = c
    screen = 'join'
    return show()
  }
  if (code.startsWith('S.')) {
    const s = decodeStatus(code)
    if (!s) { flash = '⚠️ Odkaz so stavom triedy je poškodený.'; screen = 'home'; return show() }
    applyStatus(s)
    return show()
  }
}

function applyStatus(s) {
  const j = state.classJoined.find(x => x.id === s.id)
  if (!j) { flash = '🤔 Tento stav patrí k výzve, do ktorej nie si prihlásený. Najprv otvor odkaz na prihlásenie od učiteľa.'; screen = 'home'; return }
  j.total = s.total
  j.target = s.target
  j.deadline = s.deadline
  j.statusAt = Date.now()
  let reward = ''
  if (s.total >= s.target && !j.rewarded) {
    j.rewarded = true
    addCoins(GOAL_COINS)
    giveCard('🏫 Za splnenú triednu výzvu')
    soundAchievement()
    launchConfetti(3000)
    reward = `🎉 <b>Trieda splnila cieľ!</b> Dostávaš 🪙 +${GOAL_COINS} a kartu do albumu.`
  }
  saveAll()
  statusInfo = { j, reward }
  screen = 'status'
}

// ---------- vykreslenie ----------

const head = (title, back) => `
  <div class="mx-head">
    ${back ? `<button class="mx-close" data-cl="${back}">←</button>` : ''}
    <h3>${title}</h3>
    <button class="mx-close" data-cl="close">✕</button>
  </div>`

const bar = (have, target) => {
  const pct = Math.min(100, Math.round(have / Math.max(1, target) * 100))
  return `<div class="alb-progress cl-bar ${have >= target ? 'done' : ''}"><div style="width:${pct}%"></div><span>${have} / ${target}${have >= target ? ' 🎉' : ''}</span></div>`
}

function render() {
  const m = $('classModal')
  if (screen === 'join') m.innerHTML = joinHtml()
  else if (screen === 'status') m.innerHTML = statusHtml()
  else if (screen === 'create') m.innerHTML = createHtml()
  else if (screen === 'detail') m.innerHTML = detailHtml()
  else m.innerHTML = homeHtml()
  flash = ''
}

function homeHtml() {
  const mine = state.classJoined.slice().reverse()
  const teach = state.classChallenges.slice().reverse()
  return head('🏫 Triedne výzvy') + `
    <p class="mx-intro">Celá trieda plní spoločný cieľ — napríklad <b>200 úloh spolu</b>. Každý žiak normálne hrá
      a jeho úlohy sa do výzvy počítajú samé. Keď trieda cieľ splní, každý dostane odmenu.</p>
    ${flash ? `<p class="mx-result">${flash}</p>` : ''}
    <div class="quest-group-label">🎒 Moje výzvy (žiak)</div>
    ${mine.length ? `<div class="tc-list">${mine.map(j => `
      <div class="tc-mine">
        <div class="tc-mine-head">
          <b>${esc(j.name)}</b>
          <small>${describe(j)} · cieľ triedy ${goalText(j)} · do ${dateLabel(j.deadline)} (${daysLeft(j)})</small>
        </div>
        <p class="cl-my">Môj príspevok: <b>${j.count}</b> ${TYPES[j.type].unit}</p>
        ${j.statusAt ? `<small class="tc-hint">Trieda podľa posledného stavu od učiteľa:</small>${bar(j.total, j.target)}` : ''}
        <div class="btn-row mx-buttons">
          <button class="mx-primary" data-cl="sendprogress" data-id="${j.id}">📤 Poslať príspevok učiteľovi</button>
          <button data-cl="leave" data-id="${j.id}" class="${pendingDelete === 'j' + j.id ? 'tc-danger' : ''}">${pendingDelete === 'j' + j.id ? 'Naozaj odísť?' : '🚪 Odísť'}</button>
        </div>
      </div>`).join('')}</div>`
    : '<p class="tn-empty">Nie si v žiadnej výzve. Keď ti učiteľ pošle odkaz, klikni naň a prihlás sa.</p>'}
    <div class="quest-group-label">👩‍🏫 Výzvy pre moju triedu (učiteľ)</div>
    ${teach.length ? `<div class="tc-list">${teach.map(c => `
      <button class="tc-set" data-cl="open" data-id="${c.id}">
        <span class="tc-set-name">${esc(c.name)}</span>
        <small>${describe(c)} · ${sumOf(c)}/${c.target} · 👥 ${c.students.length} · ${daysLeft(c)}</small>
      </button>`).join('')}</div>` : ''}
    <div class="btn-row mx-buttons"><button data-cl="create">➕ Vytvoriť výzvu pre triedu</button></div>
    <p id="clMsg" class="mx-result"></p>`
}

const sumOf = c => c.students.reduce((a, s) => a + s.count, 0)

function createHtml() {
  const def = new Date(); def.setDate(def.getDate() + 7)
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  return head('➕ Nová triedna výzva', 'home') + `
    <div class="tc-form">
      <label>Názov výzvy<input id="clName" maxlength="${NAME_MAX}" placeholder="napr. 5.A – Vianočná výzva" autocomplete="off"></label>
      <label>Typ výzvy<select id="clType">${Object.entries(TYPES).map(([k, t]) => `<option value="${k}">${t.icon} ${t.name}</option>`).join('')}</select></label>
      <label id="clThemeWrap" style="display:none">Téma<select id="clTheme">${Object.entries(PUZZLE_THEMES).filter(([k]) => k !== 'all').map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
      <label>Cieľ pre celú triedu<input id="clTarget" type="number" min="1" max="99999" value="200" inputmode="numeric"></label>
      <label>Termín (vrátane)<input id="clDeadline" type="date" min="${iso(new Date())}" value="${iso(def)}"></label>
    </div>
    <p class="tc-hint" id="clTypeDesc">Počíta sa: ${TYPES.u.desc}.</p>
    ${flash ? `<p class="mx-result">${flash}</p>` : ''}
    <div class="btn-row mx-buttons"><button class="mx-primary" data-cl="save">✅ Vytvoriť a získať odkaz</button></div>`
}

function detailHtml() {
  const c = state.classChallenges.find(x => x.id === openId)
  if (!c) { screen = 'home'; return homeHtml() }
  const total = sumOf(c)
  const rows = c.students.slice().sort((a, b) => b.count - a.count)
  const iso = s => { const d = fromYmd(s); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }
  return head('🏫 ' + esc(c.name), 'home') + `
    <p class="cl-desc">${describe(c)} · do ${dateLabel(c.deadline)} (${daysLeft(c)})</p>
    ${bar(total, c.target)}
    ${flash ? `<p class="mx-result">${flash}</p>` : ''}
    <div class="quest-group-label">1️⃣ Odkaz na prihlásenie pre žiakov</div>
    <div class="duel-code"><input readonly value="${esc(SITE_URL + '?trieda=' + joinCode(c))}"><button data-cl="copyjoin">📋 Kopírovať</button></div>
    <p class="tc-hint">Žiak klikne, napíše meno a odvtedy sa mu do výzvy samé počítajú ${TYPES[c.type].desc}.</p>
    <div class="quest-group-label">2️⃣ Príspevky žiakov (${c.students.length})</div>
    ${rows.length ? `<div class="tn-table">${rows.map((s, i) => `
      <div class="tn-row">
        <span class="tn-pos">${['🥇', '🥈', '🥉'][i] || i + 1 + '.'}</span>
        <span class="tn-name">${esc(s.name)}</span>
        <span class="tn-score">${s.count}</span>
        <button class="tn-del" data-cl="delstudent" data-name="${esc(s.name)}" title="Odstrániť">✕</button>
      </div>`).join('')}</div>` : '<p class="tn-empty">Zatiaľ žiadne príspevky. Žiaci ti pošlú kódy cez 📤 Poslať príspevok učiteľovi.</p>'}
    <textarea id="clCodes" rows="3" placeholder="Vlož kódy od žiakov — aj celé správy, appka si kódy nájde sama"></textarea>
    <div class="btn-row mx-buttons"><button class="mx-primary" data-cl="addcodes">➕ Pridať príspevky</button></div>
    <div class="quest-group-label">3️⃣ Pošli triede stav</div>
    <p class="tc-hint">Žiaci uvidia spoločný progres (${total}/${c.target}). Keď je cieľ splnený, po otvorení odkazu dostanú odmenu.</p>
    <div class="btn-row mx-buttons"><button data-cl="copystatus">📣 Kopírovať odkaz so stavom triedy</button></div>
    <div class="quest-group-label">⚙️ Zmeniť cieľ alebo termín</div>
    <div class="tc-form">
      <label>Cieľ<input id="clEditTarget" type="number" min="1" max="99999" value="${c.target}" inputmode="numeric"></label>
      <label>Termín<input id="clEditDeadline" type="date" value="${iso(c.deadline)}"></label>
    </div>
    <p class="tc-hint">Zmena sa žiakom prejaví, keď im pošleš nový odkaz so stavom triedy.</p>
    <div class="btn-row mx-buttons">
      <button data-cl="saveedit">💾 Uložiť zmeny</button>
      <button data-cl="delete" class="${pendingDelete === c.id ? 'tc-danger' : ''}">${pendingDelete === c.id ? '🗑 Naozaj zmazať?' : '🗑 Zmazať výzvu'}</button>
    </div>
    <p id="clMsg" class="mx-result"></p>`
}

function joinHtml() {
  const c = pendingJoin
  const def = state.profileName && state.profileName !== 'Hráč' ? state.profileName : ''
  return head('🏫 Triedna výzva') + `
    <div class="duel-vs">
      <div class="duel-big">🏫</div>
      <p><b>${esc(c.name)}</b></p>
      <p>${describe(c)} · cieľ triedy: <b>${goalText(c)}</b></p>
      <p>do ${dateLabel(c.deadline)} (${daysLeft(c)})</p>
    </div>
    <p class="mx-intro">Prihlás sa svojím menom. Odvtedy sa ti do výzvy samé počítajú ${TYPES[c.type].desc}
      — stačí normálne hrať. Svoj príspevok potom pošleš učiteľovi.</p>
    ${flash ? `<p class="mx-result">${flash}</p>` : ''}
    <div class="duel-code"><input id="clStudentName" maxlength="24" placeholder="Meno a priezvisko" value="${esc(def)}" autocomplete="off"></div>
    <div class="btn-row mx-buttons"><button class="mx-primary" data-cl="join">✅ Prihlásiť sa</button></div>`
}

function statusHtml() {
  const { j, reward } = statusInfo
  return head('🏫 ' + esc(j.name)) + `
    <p class="cl-desc">${describe(j)} · do ${dateLabel(j.deadline)} (${daysLeft(j)})</p>
    <div class="quest-group-label">Stav celej triedy</div>
    ${bar(j.total, j.target)}
    ${reward ? `<p class="mx-result">${reward}</p>` : j.total >= j.target ? '<p class="mx-result">🎉 Trieda cieľ splnila!</p>' : `<p class="mx-result">Ešte chýba <b>${j.target - j.total}</b> ${TYPES[j.type].unit}. Do toho! 💪</p>`}
    <p class="cl-my">Môj príspevok: <b>${j.count}</b> ${TYPES[j.type].unit}</p>
    <div class="btn-row mx-buttons">
      <button class="mx-primary" data-cl="sendprogress" data-id="${j.id}">📤 Poslať príspevok učiteľovi</button>
      <button data-cl="home">🏫 Moje výzvy</button>
    </div>
    <p id="clMsg" class="mx-result"></p>`
}

// ---------- akcie ----------

function saveNew() {
  const name = cleanName($('clName').value, NAME_MAX)
  const type = $('clType').value
  const target = Math.min(99999, Math.max(1, parseInt($('clTarget').value, 10) || 0))
  const dl = $('clDeadline').value
  if (!name) { flash = '✍️ Napíš názov výzvy.'; return }
  if (!dl) { flash = '📅 Vyber termín.'; return }
  const deadline = ymd(new Date(dl + 'T12:00:00'))
  if (endOf(deadline) < Date.now()) { flash = '📅 Termín už uplynul — vyber neskorší dátum.'; return }
  const id = hash36(name + '|' + Date.now() + '|' + Math.random(), 6)
  state.classChallenges = state.classChallenges.concat({
    id, name, type, theme: type === 't' ? $('clTheme').value : '', target, deadline, created: Date.now(), students: [],
  }).slice(-30)
  saveAll()
  openId = id
  screen = 'detail'
  flash = '✅ Výzva je vytvorená. Skopíruj odkaz na prihlásenie a pošli ho triede.'
}

function saveEdit() {
  const c = state.classChallenges.find(x => x.id === openId)
  const target = Math.min(99999, Math.max(1, parseInt($('clEditTarget').value, 10) || c.target))
  const dl = $('clEditDeadline').value
  c.target = target
  if (dl) c.deadline = ymd(new Date(dl + 'T12:00:00'))
  saveAll()
  flash = '💾 Uložené. Nezabudni triede poslať nový odkaz so stavom (📣).'
}

function addCodes() {
  const c = state.classChallenges.find(x => x.id === openId)
  const found = ($('clCodes').value || '').match(/T[0-9a-z]{6}\.[0-9a-z]{1,5}\.[0-9a-z]{3}\.\S{1,40}/g) || []
  let added = 0, other = 0, bad = 0
  for (const raw of found) {
    const p = decodeProgress(raw) || decodeProgress(raw.replace(/[.,;:!?)"'”]+$/, ''))
    if (!p) { bad++; continue }
    if (p.id !== c.id) { other++; continue }
    c.students = c.students.filter(s => s.name !== p.name).concat({ name: p.name, count: p.count }).slice(-200)
    added++
  }
  saveAll()
  const parts = []
  if (added) parts.push(`✅ Pridané príspevky: ${added}`)
  if (other) parts.push(`⚠️ ${other} kód(y) patria k inej výzve`)
  if (bad) parts.push(`❌ ${bad} kód(y) sú poškodené alebo upravené`)
  flash = parts.join(' · ') || '❌ Nenašiel som žiadny kód príspevku (začína písmenom T).'
}

async function copy(text, okMsg) {
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ text }); return } catch (e) { if (e.name === 'AbortError') return }
  }
  try {
    await navigator.clipboard.writeText(text)
    const el = $('clMsg')
    if (el) el.textContent = okMsg
  } catch {
    window.prompt('Skopíruj (Ctrl+C):', text)
  }
}

export function initClass() {
  updateClassButton()
  if (!isClassReleased()) {
    const t = setInterval(() => { if (isClassReleased()) { updateClassButton(); clearInterval(t) } }, 30000)
  }
  const m = $('classModal')
  m.addEventListener('click', e => {
    const b = e.target.closest('[data-cl]')
    if (!b) return
    const a = b.dataset.cl
    if (a === 'close') return closeClass()
    if (a !== 'delete' && a !== 'leave') pendingDelete = null
    if (a === 'home') screen = 'home'
    else if (a === 'create') screen = 'create'
    else if (a === 'save') saveNew()
    else if (a === 'open') { openId = b.dataset.id; screen = 'detail' }
    else if (a === 'saveedit') saveEdit()
    else if (a === 'addcodes') addCodes()
    else if (a === 'delstudent') {
      const c = state.classChallenges.find(x => x.id === openId)
      c.students = c.students.filter(s => s.name !== b.dataset.name)
      saveAll()
    }
    else if (a === 'delete') {
      if (pendingDelete !== openId) pendingDelete = openId
      else {
        state.classChallenges = state.classChallenges.filter(x => x.id !== openId)
        saveAll(); pendingDelete = null; screen = 'home'; flash = '🗑 Výzva zmazaná.'
      }
    }
    else if (a === 'leave') {
      const key = 'j' + b.dataset.id
      if (pendingDelete !== key) pendingDelete = key
      else {
        state.classJoined = state.classJoined.filter(j => j.id !== b.dataset.id)
        saveAll(); pendingDelete = null; flash = '🚪 Z výzvy si odišiel.'
      }
    }
    else if (a === 'join') {
      const name = cleanName($('clStudentName').value, 24)
      if (!name) { flash = '✍️ Najprv napíš svoje meno.'; render(); return }
      const c = pendingJoin
      state.classJoined = state.classJoined.concat({ ...c, student: name, joinedAt: Date.now(), count: 0, total: 0, statusAt: 0, rewarded: false }).slice(-20)
      saveAll()
      pendingJoin = null
      screen = 'home'
      flash = `✅ Si prihlásený do výzvy <b>${esc(c.name)}</b>. Odteraz sa ti počítajú ${TYPES[c.type].desc}.`
    }
    else if (a === 'copyjoin') {
      const c = state.classChallenges.find(x => x.id === openId)
      return copy(`🏫 Triedna výzva „${c.name}“ — ${describe(c)}, cieľ triedy ${goalText(c)} do ${dateLabel(c.deadline)}.\nPrihlás sa tu: ${SITE_URL}?trieda=${joinCode(c)}`, '✅ Odkaz skopírovaný — pošli ho triede.')
    }
    else if (a === 'copystatus') {
      const c = state.classChallenges.find(x => x.id === openId)
      const total = sumOf(c)
      return copy(`🏫 ${c.name}: trieda má ${total}/${c.target} ${TYPES[c.type].unit}!${total >= c.target ? ' 🎉 Cieľ je splnený — otvor odkaz a vyzdvihni si odmenu!' : ''}\nStav triedy: ${SITE_URL}?trieda=${statusCode(c, total)}`, '✅ Stav skopírovaný — pošli ho triede.')
    }
    else if (a === 'sendprogress') {
      const j = state.classJoined.find(x => x.id === b.dataset.id)
      if (!j) return
      return copy(`🏫 ${j.name} — môj príspevok: ${j.count} ${TYPES[j.type].unit} (${j.student})\nKód pre učiteľa: ${progressCode(j)}`, '✅ Skopírované — vlož to učiteľovi do správy.')
    }
    render()
  })
  m.addEventListener('change', e => {
    if (e.target.id === 'clType') {
      $('clThemeWrap').style.display = e.target.value === 't' ? '' : 'none'
      $('clTypeDesc').textContent = 'Počíta sa: ' + TYPES[e.target.value].desc + '.'
    }
  })
  m.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.id === 'clStudentName') m.querySelector('[data-cl="join"]').click()
  })
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && m.classList.contains('open')) closeClass()
  })
}
