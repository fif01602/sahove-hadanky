// 👩‍🏫 REŽIM UČITEĽA — bez servera.
// Učiteľ poskladá sadu úloh (téma, obtiažnosť, počet) a dostane odkaz ?sada=KÓD.
// V kóde sú poradové čísla úloh v puzzles.json + kontrolný súčet + názov sady.
// Žiak otvorí odkaz, zadá meno, rieši (zlý ťah = chyba, môže skúšať znova, alebo preskočí)
// a na konci dostane výsledkový kód. Učiteľ kódy vloží do tabuľky svojej sady.
// Všetko sa ukladá len v prehliadači učiteľa (state.teacherSets).

import { state, saveAll } from './state.js'
import { pieceImageUrl } from './game-instance.js'
import { addCoins } from './coins.js'
import { soundCorrect, soundWrong, soundSolved } from './audio.js'
import { launchConfetti } from './confetti.js'
import { PUZZLE_THEMES } from './puzzle-filters.js'
import { isUpdate1412Released, onUpdate1412Release } from './update-1412.js'

const SITE_URL = 'https://fif01602.github.io/sahove-hadanky/'
const LEVELS = [
  { id: 'easy', icon: '🟢', name: 'Ľahké', lo: 600, hi: 1200 },
  { id: 'medium', icon: '🟡', name: 'Stredné', lo: 1200, hi: 1600 },
  { id: 'hard', icon: '🔴', name: 'Ťažké', lo: 1600, hi: 2100 },
  { id: 'mixed', icon: '🎯', name: 'Zmiešané', lo: 600, hi: 2100 },
]
const COUNTS = [5, 10, 15, 20]
const MAX_SETS = 30
const MAX_STUDENTS = 60
const NAME_MAX = 40

const $ = id => document.getElementById(id)
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
const cleanName = (s, max) => String(s || '').replace(/[^\p{L}\p{N} _\-–.,!?()]/gu, '').trim().slice(0, max)

let screen = 'home'   // home | sets | set | student | play | done
let homeTab = 'new'   // new | sets
let draft = null      // { name, theme, level, count, idx[] }
let openSetId = null
let student = null    // { set, preview, name } — sada od učiteľa, ktorú rieši žiak
let run = null        // { puzzles, i, results[], mistake, start, game, board, moveIndex, over }
let flash = ''
let pendingDelete = null

export const isTeacherReleased = isUpdate1412Released

// ---------- kódy ----------

function hash36(str, len) {
  let h = 2166136261
  for (const c of str) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) }
  return (h >>> 0).toString(36).padStart(7, '0').slice(-len)
}

const idxCode = idx => idx.map(i => i.toString(36).padStart(4, '0')).join('')
const fensSum = idx => hash36(idx.map(i => state.allPuzzles[i] ? state.allPuzzles[i].fen : '?').join('|'), 3)

// sada: <čísla úloh po 4 znakoch>.<kontrola>.<názov>
function encodeSet(name, idx) {
  return `${idxCode(idx)}.${fensSum(idx)}.${encodeURIComponent(name)}`
}

function decodeSet(code) {
  const m = /^((?:[0-9a-z]{4}){1,20})\.([0-9a-z]{3})\.(.{1,200})$/.exec(code || '')
  if (!m) return null
  const idx = m[1].match(/.{4}/g).map(x => parseInt(x, 36))
  if (idx.some(i => !state.allPuzzles[i])) return { invalid: true }
  if (fensSum(idx) !== m[2]) return { invalid: true } // puzzles.json sa medzitým zmenil
  let name
  try { name = cleanName(decodeURIComponent(m[3]), NAME_MAX) } catch { return null }
  return { id: setIdOf(idx, name), name: name || 'Sada úloh', idx }
}

const setIdOf = (idx, name) => hash36(idxCode(idx) + '|' + name, 6)

// výsledok žiaka: <id sady>.<0/1/2 za každú úlohu>.<sekundy>.<kontrola>.<meno>
// 2 = napoprvé, 1 = s chybou, 0 = preskočené
function resultCheck(setId, digits, secs, name) { return hash36(`ucitel|${setId}|${digits}|${secs}|${name}`, 3) }

function encodeResult(setId, results, secs, name) {
  const digits = results.join('')
  const s = secs.toString(36)
  return `${setId}.${digits}.${s}.${resultCheck(setId, digits, s, name)}.${name.replace(/ /g, '_')}`
}

function decodeResult(code) {
  const m = /^([0-9a-z]{6})\.([012]{1,20})\.([0-9a-z]{1,4})\.([0-9a-z]{3})\.(\S{1,40})$/.exec(code || '')
  if (!m) return null
  const name = m[5].replace(/_/g, ' ') // meno je v kóde čitateľne, medzery ako _
  if (resultCheck(m[1], m[2], m[3], name) !== m[4]) return null // ručne upravený kód
  return { setId: m[1], results: m[2].split('').map(Number), secs: parseInt(m[3], 36), name }
}

// ---------- výber úloh ----------

function poolFor(theme, levelId) {
  const lv = LEVELS.find(l => l.id === levelId)
  const out = []
  state.allPuzzles.forEach((p, i) => {
    const r = parseInt(p.rating, 10)
    if (r < lv.lo || r >= lv.hi || p.moves.length > 7) return
    if (theme !== 'all' && !p.theme.split(' ').includes(theme)) return
    out.push(i)
  })
  return out
}

function pickFrom(pool, n, exclude = []) {
  const left = pool.filter(i => !exclude.includes(i))
  const out = []
  while (out.length < n && left.length) out.push(left.splice(Math.floor(Math.random() * left.length), 1)[0])
  return out
}

function sortByRating(idx) {
  return idx.slice().sort((a, b) => parseInt(state.allPuzzles[a].rating, 10) - parseInt(state.allPuzzles[b].rating, 10))
}

// ---------- otvorenie ----------

export function updateTeacherButton() {
  const b = $('teacherBtn')
  if (b) b.style.display = isTeacherReleased() ? '' : 'none'
}

export function openTeacher() {
  if (!isTeacherReleased()) return
  screen = 'home'
  flash = ''
  // žiak (nemá vlastné sady, ale má výsledky) → rovno jeho kódy
  if (!state.teacherSets.length && state.studentResults.length) homeTab = 'mine'
  else if (homeTab === 'mine' && !state.studentResults.length) homeTab = 'new'
  show()
}

function show() {
  $('teacherModal').classList.add('open')
  $('teacherBackdrop').classList.add('open')
  render()
}

export function closeTeacher() {
  run = null
  student = null
  pendingDelete = null
  $('teacherModal').classList.remove('open')
  $('teacherBackdrop').classList.remove('open')
}

// Zavolá main.js po načítaní puzzles.json — ?sada=… (žiak) otvorí sadu od učiteľa.
export function checkTeacherLink() {
  const code = new URLSearchParams(location.search).get('sada')
  if (!code || !isTeacherReleased()) return
  const url = new URL(location.href)
  url.searchParams.delete('sada')
  history.replaceState(null, '', url)
  const set = decodeSet(code)
  if (!set) return
  if (set.invalid) {
    screen = 'home'
    flash = '⚠️ Tento odkaz na sadu úloh už nie je platný. Popros učiteľa o nový.'
    return show()
  }
  student = { set, preview: false, name: state.profileName && state.profileName !== 'Hráč' ? state.profileName : '' }
  screen = 'student'
  show()
}

// ---------- vykreslenie ----------

const head = (title, back) => `
  <div class="mx-head">
    ${back ? `<button class="mx-close" data-tc="${back}">←</button>` : ''}
    <h3>${title}</h3>
    <button class="mx-close" data-tc="close">✕</button>
  </div>`

function render() {
  const m = $('teacherModal')
  if (screen === 'set') m.innerHTML = setHtml()
  else if (screen === 'student') m.innerHTML = studentIntroHtml()
  else if (screen === 'play') return // hra sa prekresľuje priebežne
  else m.innerHTML = homeHtml()
  flash = ''
}

function homeHtml() {
  const n = state.teacherSets.length
  return head('👩‍🏫 Režim učiteľa') + `
    <p class="mx-intro">Poskladaj žiakom sadu úloh a pošli im odkaz. Každý žiak dostane po vyriešení
      <b>výsledkový kód</b> — ten ti pošle a ty ho vložíš do tabuľky. Uvidíš, kto čo vyriešil, s koľkými chybami a ako dlho mu to trvalo.</p>
    <div class="alb-tabs">
      <button class="${homeTab === 'new' ? 'active' : ''}" data-tc="hometab" data-tab="new">📝 Nová sada</button>
      <button class="${homeTab === 'sets' ? 'active' : ''}" data-tc="hometab" data-tab="sets">📚 Moje sady (${n})</button>
      ${state.studentResults.length ? `<button class="${homeTab === 'mine' ? 'active' : ''}" data-tc="hometab" data-tab="mine">📨 Moje výsledky</button>` : ''}
    </div>
    ${flash ? `<p class="mx-result">${flash}</p>` : ''}
    ${homeTab === 'sets' ? setsListHtml() : homeTab === 'mine' ? myResultsHtml() : newSetHtml()}`
}

function newSetHtml() {
  const d = draft || { name: '', theme: 'all', level: 'easy', count: 10, idx: null }
  draft = d
  const opt = (v, cur, label) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${label}</option>`
  return `
    <div class="tc-form">
      <label>Názov sady<input id="tcName" maxlength="${NAME_MAX}" placeholder="napr. Vidličky – 5.A" value="${esc(d.name)}" autocomplete="off"></label>
      <label>Téma<select id="tcTheme">${Object.entries(PUZZLE_THEMES).map(([k, v]) => opt(k, d.theme, v)).join('')}</select></label>
      <label>Obtiažnosť<select id="tcLevel">${LEVELS.map(l => opt(l.id, d.level, `${l.icon} ${l.name} (${l.lo}–${l.hi})`)).join('')}</select></label>
      <label>Počet úloh<select id="tcCount">${COUNTS.map(c => opt(String(c), String(d.count), c + ' úloh')).join('')}</select></label>
    </div>
    <div class="btn-row mx-buttons"><button data-tc="pick">🎲 ${d.idx ? 'Vybrať znova' : 'Vybrať úlohy'}</button></div>
    ${d.idx ? draftListHtml(d) : ''}`
}

function draftListHtml(d) {
  if (!d.idx.length) return '<p class="mx-result">⚠️ Pre túto tému a obtiažnosť nie sú žiadne úlohy. Skús inú kombináciu.</p>'
  return `
    <div class="quest-group-label">Vybrané úlohy (${d.idx.length}) — 🔄 vymení úlohu za inú</div>
    <div class="tc-list">${d.idx.map((i, k) => {
      const p = state.allPuzzles[i]
      return `<div class="tc-item">
        <span class="tc-n">${k + 1}.</span>
        <span class="tc-desc">${themeLabel(p)} · ${p.fen.split(' ')[1] === 'w' ? '⚪' : '⚫'} na ťahu</span>
        <span class="tc-rating">${p.rating}</span>
        <button data-tc="swap" data-k="${k}" title="Vymeniť za inú">🔄</button>
      </div>`
    }).join('')}</div>
    ${d.idx.length < d.count ? `<p class="mx-result">Našlo sa len ${d.idx.length} úloh.</p>` : ''}
    <div class="btn-row mx-buttons"><button class="mx-primary" data-tc="save">✅ Uložiť sadu a získať odkaz</button></div>`
}

function themeLabel(p) {
  const t = p.theme.split(' ').find(x => PUZZLE_THEMES[x] && x !== 'all')
  return t ? PUZZLE_THEMES[t] : '🧩 Taktika'
}

// 📨 výsledky, ktoré som riešil ako žiak — aby sa kód nestratil po zatvorení okna
function myResultsHtml() {
  return `<p class="mx-intro">Tu sú kódy z úloh od učiteľa, ktoré si vyriešil. Ak si kód učiteľovi ešte neposlal,
      skopíruj ho a pošli mu ho.</p>
    <div class="tc-list">${state.studentResults.slice().reverse().map((r, k) => `
      <div class="tc-mine">
        <div class="tc-mine-head"><b>${esc(r.setName)}</b><small>${r.solved}/${r.n} · ⭐ ${r.first} napoprvé · ⏱ ${fmt(r.secs)} · ${new Date(r.at).toLocaleDateString('sk-SK')}</small></div>
        <div class="duel-code"><input readonly value="${esc(r.code)}"><button data-tc="copymine" data-k="${state.studentResults.length - 1 - k}">📋 Kopírovať</button></div>
      </div>`).join('')}</div>`
}

function setsListHtml() {
  if (!state.teacherSets.length) return '<p class="tn-empty">Zatiaľ nemáš žiadnu sadu. Vytvor ju na karte 📝 Nová sada.</p>'
  return `<div class="tc-list">${state.teacherSets.slice().reverse().map(s => `
    <button class="tc-set" data-tc="openset" data-id="${s.id}">
      <span class="tc-set-name">${esc(s.name)}</span>
      <small>${s.idx.length} úloh · 👥 ${s.students.length} žiakov · ${new Date(s.created).toLocaleDateString('sk-SK')}</small>
    </button>`).join('')}</div>`
}

const setById = id => state.teacherSets.find(s => s.id === id)
const linkOf = s => `${SITE_URL}?sada=${encodeSet(s.name, s.idx)}`

function setHtml() {
  const s = setById(openSetId)
  if (!s) { screen = 'home'; return homeHtml() }
  const n = s.idx.length
  const rows = s.students.slice().sort((a, b) => score(b) - score(a) || a.secs - b.secs)
  const perPuzzle = s.idx.map((_, k) => {
    if (!s.students.length) return null
    return Math.round(s.students.filter(st => st.results[k] === 2).length / s.students.length * 100)
  })
  return head('📚 ' + esc(s.name), 'sets') + `
    <div class="quest-group-label">Odkaz pre žiakov</div>
    <div class="duel-code"><input id="tcLink" readonly value="${esc(linkOf(s))}"><button data-tc="copylink">📋 Kopírovať</button></div>
    <p class="tc-hint">Pošli odkaz žiakom (napr. cez Edupage alebo e-mail). Kto ho otvorí, dostane presne tieto úlohy.</p>
    ${flash ? `<p class="mx-result">${flash}</p>` : ''}
    <div class="quest-group-label">Výsledky žiakov (${s.students.length})</div>
    ${rows.length ? `<div class="tc-table">
      <div class="tc-row tc-th"><span>Žiak</span><span>✅</span><span>Úlohy</span><span>⏱</span><span></span></div>
      ${rows.map(st => `
      <div class="tc-row">
        <span class="tc-name">${esc(st.name)}</span>
        <span class="tc-score">${st.results.filter(r => r > 0).length}/${n}</span>
        <span class="tc-dots">${st.results.map(r => `<i class="r${r}"></i>`).join('')}</span>
        <span class="tc-time">${fmt(st.secs)}</span>
        <button data-tc="delstudent" data-name="${esc(st.name)}" title="Odstrániť">✕</button>
      </div>`).join('')}
    </div>
    <div class="tc-legend"><span><i class="r2"></i> napoprvé</span><span><i class="r1"></i> s chybou</span><span><i class="r0"></i> preskočené</span></div>
    <div class="quest-group-label">Úspešnosť napoprvé po úlohách</div>
    <div class="tc-bars">${perPuzzle.map((pct, k) => `
      <div class="tc-bar" title="Úloha ${k + 1}: ${pct} % napoprvé"><div style="height:${Math.max(4, pct)}%" class="${pct < 40 ? 'low' : ''}"></div><span>${k + 1}</span></div>`).join('')}
    </div>
    <p class="tc-hint">Nízke stĺpce = úlohy, s ktorými mala trieda najväčší problém.</p>`
    : '<p class="tn-empty">Zatiaľ žiadne výsledky. Keď ti žiaci pošlú kódy, vlož ich nižšie.</p>'}
    <div class="quest-group-label">Vlož kódy od žiakov</div>
    <textarea id="tcCodes" rows="3" placeholder="Jeden alebo viac kódov — môžeš vložiť aj celé správy, appka si kódy nájde sama"></textarea>
    <div class="btn-row mx-buttons">
      <button class="mx-primary" data-tc="addcodes">➕ Pridať výsledky</button>
      <button data-tc="tryset">▶ Vyskúšať sadu</button>
      <button data-tc="delset" class="${pendingDelete === s.id ? 'tc-danger' : ''}">${pendingDelete === s.id ? '🗑 Naozaj zmazať?' : '🗑 Zmazať sadu'}</button>
    </div>`
}

const score = st => st.results.reduce((a, r) => a + r, 0)

function studentIntroHtml() {
  const s = student.set
  return head('👩‍🏫 Úlohy od učiteľa') + `
    <div class="duel-vs">
      <div class="duel-big">📝</div>
      <p><b>${esc(s.name)}</b></p>
      <p>${s.idx.length} úloh · čas sa meria, ale nie je obmedzený</p>
    </div>
    ${flash ? `<p class="mx-result">${flash}</p>` : ''}
    <p class="mx-intro">Napíš svoje meno, aby učiteľ vedel, čí je výsledok. Keď sa pomýliš, môžeš skúsiť znova
      — učiteľ len uvidí, že úloha nebola napoprvé.</p>
    <div class="duel-code"><input id="tcStudentName" maxlength="24" placeholder="Meno a priezvisko" value="${esc(student.name)}" autocomplete="off"></div>
    <div class="btn-row mx-buttons"><button class="mx-primary" data-tc="startstudent">▶ Začať</button></div>`
}

// ---------- riešenie ----------

function startPlay() {
  run = {
    puzzles: student.set.idx.map(i => state.allPuzzles[i]),
    i: 0, results: [], mistake: false, start: Date.now(), over: false,
  }
  screen = 'play'
  const m = $('teacherModal')
  m.innerHTML = head(`📝 ${esc(student.set.name)}`) + `
    <div class="ct-bar"><span id="tcProgress"></span><span id="tcTimer" class="duel-timer"></span></div>
    <div id="tcDots" class="duel-dots tn-dots"></div>
    <div class="mx-board-wrap"><div id="tcBoard"></div></div>
    <p id="tcStatus" class="mx-result"></p>
    <div class="btn-row mx-buttons"><button data-tc="skip">⏭ Preskočiť úlohu</button></div>`
  $('tcBoard').style.width = Math.min(380, m.clientWidth - 40) + 'px'
  run.board = Chessboard('tcBoard', {
    draggable: true,
    pieceTheme: p => pieceImageUrl(p),
    onDragStart: (src, piece) => canMove() && piece[0] === run.game.turn(),
    onDrop: handleDrop,
    onSnapEnd: () => run && run.game && run.board.position(run.game.fen(), false),
  })
  loadPuzzle()
  clearInterval(run.timer)
  run.timer = setInterval(() => {
    if (!run || run.over) return
    const t = $('tcTimer')
    if (t) t.textContent = '⏱ ' + fmt(Math.floor((Date.now() - run.start) / 1000))
  }, 500)
}

function loadPuzzle() {
  const p = run.puzzles[run.i]
  run.game = new Chess(p.fen)
  run.moveIndex = 0
  run.mistake = false
  clearSelection()
  run.board.orientation(run.game.turn() === 'w' ? 'white' : 'black')
  run.board.position(p.fen, false)
  highlight(null, null)
  setStatus(`${run.game.turn() === 'w' ? '⚪ Biely' : '⚫ Čierny'} je na ťahu — nájdi najlepší ťah!`)
  renderProgress()
}

function renderProgress() {
  const n = run.puzzles.length
  $('tcProgress').textContent = `Úloha ${Math.min(run.i + 1, n)}/${n}`
  $('tcDots').innerHTML = Array.from({ length: n }, (_, k) => {
    const r = run.results[k]
    return `<span class="duel-dot ${r === 2 ? 'ok' : r === 1 ? 'mid' : r === 0 ? 'bad' : k === run.i ? 'cur' : ''}"></span>`
  }).join('')
}

const canMove = () => run && !run.over && run.game && run.moveIndex % 2 === 0
const sqEl = sq => document.querySelector('#tcBoard .square-' + sq)
function setStatus(h) { const el = $('tcStatus'); if (el) el.innerHTML = h }

function highlight(from, to) {
  document.querySelectorAll('#tcBoard .square-55d63').forEach(el => { el.style.background = '' })
  ;[from, to].forEach(sq => { const el = sq && sqEl(sq); if (el) el.style.background = '#f7ec74' })
}

let selected = null
function clearSelection() {
  selected = null
  document.querySelectorAll('#tcBoard .move-dot, #tcBoard .move-dot-capture').forEach(el => el.remove())
  document.querySelectorAll('#tcBoard .square-selected').forEach(el => el.classList.remove('square-selected'))
}

function select(sq) {
  clearSelection()
  selected = sq
  const el = sqEl(sq)
  if (el) el.classList.add('square-selected')
  run.game.moves({ square: sq, verbose: true }).forEach(m => {
    const t = sqEl(m.to)
    if (!t) return
    const dot = document.createElement('div')
    dot.className = m.captured ? 'move-dot-capture' : 'move-dot'
    t.appendChild(dot)
  })
}

function handleDrop(from, to) {
  if (to === from) {
    const was = selected === from
    clearSelection()
    if (!was) select(from)
    return 'snapback'
  }
  clearSelection()
  if (to === 'offboard') return 'snapback'
  return playerMove(from, to)
}

function handleClick(e) {
  const el = e.target.closest('#tcBoard [data-square]')
  if (!el || !canMove()) return
  const sq = el.dataset.square
  const piece = run.game.get(sq)
  if (piece && piece.color === run.game.turn()) {
    if (selected === sq) clearSelection()
    else select(sq)
    return
  }
  if (!selected) return
  const from = selected
  clearSelection()
  if (playerMove(from, sq) !== 'snapback') run.board.position(run.game.fen(), true)
}

function playerMove(from, to) {
  const p = run.puzzles[run.i]
  const expected = p.moves[run.moveIndex]
  const mv = run.game.move({ from, to, promotion: expected.length === 5 ? expected[4] : 'q' })
  if (!mv) return 'snapback'
  const uci = mv.from + mv.to + (mv.promotion || '')
  if (uci !== expected && !run.game.in_checkmate()) {
    run.game.undo()
    soundWrong()
    run.mistake = true
    setStatus('❌ To nie je najlepší ťah — skús znova, alebo úlohu preskoč.')
    return 'snapback'
  }
  highlight(mv.from, mv.to)
  run.moveIndex++
  if (run.moveIndex >= p.moves.length || run.game.in_checkmate()) {
    soundSolved()
    nextPuzzle(run.mistake ? 1 : 2, run.mistake ? '✅ Vyriešené (s chybou).' : '✅ Správne, napoprvé!')
    return
  }
  soundCorrect()
  setStatus('👍 Dobre, pokračuj…')
  const reply = p.moves[run.moveIndex]
  const idx = run.i
  setTimeout(() => {
    if (!run || run.over || run.i !== idx) return
    const r = run.game.move({ from: reply.slice(0, 2), to: reply.slice(2, 4), promotion: reply[4] })
    run.moveIndex++
    run.board.position(run.game.fen(), true)
    if (r) highlight(r.from, r.to)
  }, 300)
}

function nextPuzzle(result, msg) {
  run.results[run.i] = result
  run.i++
  setStatus(msg)
  renderProgress()
  if (run.i >= run.puzzles.length) {
    run.over = true // žiadne ďalšie ťahy; súhrn až po dobehnutí animácie posledného ťahu
    return setTimeout(finish, 800)
  }
  const idx = run.i
  setTimeout(() => { if (run && !run.over && run.i === idx) loadPuzzle() }, 700)
}

function finish() {
  if (!run) return // okno medzitým zavreté
  clearInterval(run.timer)
  const secs = Math.min(36 ** 4 - 1, Math.floor((Date.now() - run.start) / 1000))
  const set = student.set
  const n = run.puzzles.length
  const first = run.results.filter(r => r === 2).length
  const solved = run.results.filter(r => r > 0).length
  let coins = 0
  if (!student.preview && !state.teacherDone.includes(set.id)) { // odmena len za prvé dokončenie sady
    coins = run.results.reduce((a, r) => a + r, 0)
    state.teacherDone = state.teacherDone.concat(set.id).slice(-100)
    if (coins) addCoins(coins)
    saveAll()
  }
  if (first === n) launchConfetti(2000)
  const code = encodeResult(set.id, run.results, secs, student.name)
  if (!student.preview) { // zapamätať, aby sa kód dal poslať aj neskôr (Menu → Režim učiteľa → 📨)
    state.studentResults = state.studentResults.filter(r => r.setId !== set.id)
      .concat({ setId: set.id, setName: set.name, code, solved, n, first, secs, at: Date.now() }).slice(-20)
    saveAll()
  }
  run.shareText = `📝 Výsledok zo sady „${set.name}“ — ${student.name}: ${solved}/${n} úloh (${first} napoprvé) za ${fmt(secs)}\nKód pre učiteľa: ${code}`
  $('teacherModal').innerHTML = head(student.preview ? '▶ Koniec skúšky' : '📝 Hotovo!') + `
    <div class="duel-final">${solved}/${n}</div>
    <p>⭐ ${first} napoprvé · ⏱ ${fmt(secs)}${coins ? ` · 🪙 +${coins}` : ''}</p>
    <div class="duel-dots tn-dots">${run.results.map(r => `<span class="duel-dot ${r === 2 ? 'ok' : r === 1 ? 'mid' : 'bad'}"></span>`).join('')}</div>
    ${student.preview
      ? `<p class="mx-intro">Takto to uvidí žiak. Kód nižšie môžeš skúsiť vložiť do svojej tabuľky.</p>`
      : `<p class="mx-intro">Pošli tento výsledok svojmu učiteľovi — napríklad správou, cez Edupage alebo e-mail.</p>`}
    <div class="duel-code"><input id="tcResultCode" readonly value="${esc(code)}"></div>
    <div class="btn-row mx-buttons">
      <button class="mx-primary" data-tc="shareresult">📤 Poslať výsledok učiteľovi</button>
      ${student.preview ? '<button data-tc="backtoset">← Späť na sadu</button>' : '<button data-tc="close">Zavrieť</button>'}
    </div>
    ${student.preview ? '' : '<p class="tc-hint">💾 Kód si appka pamätá — nájdeš ho aj neskôr v Menu → 👩‍🏫 Režim učiteľa → 📨 Moje výsledky.</p>'}
    <p id="tcMsg" class="mx-result"></p>`
}

// ---------- akcie ----------

function readForm() {
  draft.name = cleanName($('tcName').value, NAME_MAX)
  draft.theme = $('tcTheme').value
  draft.level = $('tcLevel').value
  draft.count = +$('tcCount').value
}

function pick() {
  readForm()
  draft.idx = sortByRating(pickFrom(poolFor(draft.theme, draft.level), draft.count))
}

function swap(k) {
  readForm()
  const repl = pickFrom(poolFor(draft.theme, draft.level), 1, draft.idx)
  if (repl.length) draft.idx[k] = repl[0]
}

function saveSet() {
  readForm()
  if (!draft.idx || !draft.idx.length) return
  const name = draft.name || `${PUZZLE_THEMES[draft.theme].replace(/^\S+\s/, '')} – ${LEVELS.find(l => l.id === draft.level).name.toLowerCase()}`
  const id = setIdOf(draft.idx, name)
  if (!setById(id)) {
    state.teacherSets = state.teacherSets.concat({ id, name, idx: draft.idx.slice(), created: Date.now(), students: [] }).slice(-MAX_SETS)
    saveAll()
  }
  draft = null
  openSetId = id
  screen = 'set'
  flash = '✅ Sada je uložená. Skopíruj odkaz a pošli ho žiakom.'
}

function addCodes() {
  const s = setById(openSetId)
  const text = $('tcCodes').value || ''
  const found = text.match(/[0-9a-z]{6}\.[012]{1,20}\.[0-9a-z]{1,4}\.[0-9a-z]{3}\.\S{1,40}/g) || []
  let added = 0, other = 0, bad = 0
  for (const raw of found) {
    // kód môže byť na konci vety — skúsiť aj bez interpunkcie na konci
    const r = decodeResult(raw) || decodeResult(raw.replace(/[.,;:!?)"'”]+$/, ''))
    if (!r) { bad++; continue }
    if (r.setId !== s.id || r.results.length !== s.idx.length) { other++; continue }
    s.students = s.students.filter(st => st.name !== r.name).concat({ name: r.name, results: r.results, secs: r.secs }).slice(-MAX_STUDENTS)
    added++
  }
  saveAll()
  const parts = []
  if (added) parts.push(`✅ Pridané výsledky: ${added}`)
  if (other) parts.push(`⚠️ ${other} kód(y) patria k inej sade`)
  if (bad) parts.push(`❌ ${bad} kód(y) sú poškodené alebo upravené`)
  flash = parts.join(' · ') || '❌ Nenašiel som žiadny kód. Kód vyzerá napr. takto: <code>ab12cd.2210.5k.x7q.Jana_Nová</code>'
}

async function copy(text, okMsg) {
  if (navigator.share && matchMedia('(pointer: coarse)').matches && screen === 'play') {
    try { await navigator.share({ text }); return } catch (e) { if (e.name === 'AbortError') return }
  }
  try {
    await navigator.clipboard.writeText(text)
    const el = $('tcMsg')
    if (el) el.textContent = okMsg
    else { flash = okMsg; render() }
  } catch {
    window.prompt('Skopíruj (Ctrl+C):', text)
  }
}

export function initTeacher() {
  updateTeacherButton()
  onUpdate1412Release(updateTeacherButton)
  const m = $('teacherModal')
  m.addEventListener('click', e => {
    if (e.target.closest('#tcBoard')) return handleClick(e)
    const b = e.target.closest('[data-tc]')
    if (!b) return
    const a = b.dataset.tc
    if (a === 'close') return closeTeacher()
    if (a !== 'delset') pendingDelete = null
    if (a === 'hometab') { if (draft && $('tcName')) readForm(); homeTab = b.dataset.tab; screen = 'home' }
    else if (a === 'sets') { screen = 'home'; homeTab = 'sets' }
    else if (a === 'pick') pick()
    else if (a === 'swap') swap(+b.dataset.k)
    else if (a === 'save') saveSet()
    else if (a === 'openset') { openSetId = b.dataset.id; screen = 'set' }
    else if (a === 'copylink') return copy(linkOf(setById(openSetId)), '✅ Odkaz skopírovaný — vlož ho žiakom do správy.')
    else if (a === 'addcodes') addCodes()
    else if (a === 'delstudent') {
      const s = setById(openSetId)
      s.students = s.students.filter(st => st.name !== b.dataset.name)
      saveAll()
    }
    else if (a === 'delset') {
      if (pendingDelete !== openSetId) pendingDelete = openSetId
      else {
        state.teacherSets = state.teacherSets.filter(s => s.id !== openSetId)
        saveAll()
        pendingDelete = null
        screen = 'home'; homeTab = 'sets'
        flash = '🗑 Sada zmazaná.'
      }
    }
    else if (a === 'tryset') {
      const s = setById(openSetId)
      student = { set: { id: s.id, name: s.name, idx: s.idx }, preview: true, name: 'Skúška' }
      return startPlay()
    }
    else if (a === 'startstudent') {
      const name = cleanName($('tcStudentName').value.replace(/_/g, ' '), 24).replace(/\s+/g, ' ')
      if (!name) { student.name = ''; flash = '✍️ Najprv napíš svoje meno.'; render(); $('tcStudentName').focus(); return }
      student.name = name
      return startPlay()
    }
    else if (a === 'skip') { if (run && !run.over && canMove()) nextPuzzle(0, '⏭ Preskočené.'); return }
    else if (a === 'copymine') {
      const r = state.studentResults[+b.dataset.k]
      if (r) return copy(`📝 Výsledok zo sady „${r.setName}“: ${r.solved}/${r.n} úloh (${r.first} napoprvé) za ${fmt(r.secs)}\nKód pre učiteľa: ${r.code}`, '✅ Skopírované — vlož to učiteľovi do správy.')
    }
    else if (a === 'shareresult') return copy(run.shareText, '✅ Skopírované — vlož to učiteľovi do správy.')
    else if (a === 'backtoset') { run = null; student = null; screen = 'set' }
    render()
  })
  m.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.id === 'tcStudentName') m.querySelector('[data-tc="startstudent"]').click()
  })
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && m.classList.contains('open')) closeTeacher()
  })
}
