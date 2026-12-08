// 🏁 TRÉNING KONCOVIEK — jednoduché koncovky proti počítaču: daj mat (dámou, vežou, …)
// alebo premeň pešiaka. Hráš vždy za bieleho, počítač bráni čierneho kráľa.
// Hviezdičky podľa počtu ťahov; za každú novú hviezdičku sú mince.
// Vlastná šachovnica aj vlastný počítač (ai-worker.js) — s hlavnou hrou sa nebije.

import { state, saveAll } from './state.js'
import { pieceImageUrl } from './game-instance.js'
import { addCoins } from './coins.js'
import { soundCorrect, soundWrong, soundSolved } from './audio.js'
import { launchConfetti } from './confetti.js'

// par = [ťahov na 3 ⭐, ťahov na 2 ⭐]; inak 1 ⭐. Nad MAX_MOVES ťahov koncovka prepadne.
const LESSONS = [
  { id: 'kq',  icon: '♕', name: 'Mat dámou', level: 'Ľahká', fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1', goal: 'mate', par: [10, 16],
    tip: 'Dámou zatláčaj kráľa k okraju („krabica“ sa zmenšuje), potom priveď svojho kráľa. Pozor na pat!' },
  { id: 'krr', icon: '♜', name: 'Mat dvoma vežami', level: 'Ľahká', fen: '8/8/8/4k3/8/8/8/R3K2R w - - 0 1', goal: 'mate', par: [8, 12],
    tip: 'Veže sa striedajú ako schody — jedna drží rad, druhá dá šach o rad ďalej.' },
  { id: 'kr',  icon: '♖', name: 'Mat vežou', level: 'Stredná', fen: '8/8/8/4k3/8/8/8/4K2R w - - 0 1', goal: 'mate', par: [16, 25],
    tip: 'Veža odreže kráľa, tvoj kráľ ide oproti nemu (opozícia) a vtedy príde šach vežou.' },
  { id: 'kp',  icon: '♙', name: 'Premena pešiaka', level: 'Stredná', fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', goal: 'promote', par: [6, 10],
    tip: 'Kráľ ide pred pešiaka a vybojuje mu cestu. Opozícia rozhoduje!' },
  { id: 'kbb', icon: '♗', name: 'Mat dvoma strelcami', level: 'Ťažká', fen: '8/8/8/4k3/8/8/8/2B1KB2 w - - 0 1', goal: 'mate', par: [20, 30],
    tip: 'Strelce vedľa seba tvoria múr. Kráľa zatlač do rohu — mat sa dá len tam.' },
]
const MAX_MOVES = 50
const COINS_PER_STAR = 15
const AI_DEPTH = 2

let current = null
let eGame = null
let eBoard = null
let moves = 0
let finished = false
let thinking = false
let reqId = 0
let worker = null

const $ = id => document.getElementById(id)
const starsOf = id => state.endgameStars[id] || 0
const starStr = n => '⭐'.repeat(n) + '☆'.repeat(3 - n)

export function openEndgames() {
  $('endgameModal').classList.add('open')
  $('endgameBackdrop').classList.add('open')
  renderList()
}

export function closeEndgames() {
  current = null
  reqId++
  $('endgameModal').classList.remove('open')
  $('endgameBackdrop').classList.remove('open')
}

function renderList() {
  current = null
  reqId++
  const total = LESSONS.reduce((s, l) => s + starsOf(l.id), 0)
  $('endgameModal').innerHTML = `
    <div class="mx-head">
      <h3>🏁 Tréning koncoviek</h3>
      <button class="mx-close" data-eg="close">✕</button>
    </div>
    <p class="mx-intro">Hráš za bieleho proti počítaču. Čím menej ťahov, tým viac hviezdičiek — za každú novú je ${COINS_PER_STAR} 🪙.</p>
    <div class="mx-total">⭐ ${total} / ${LESSONS.length * 3}</div>
    <div class="eg-list">${LESSONS.map(l => `
      <button class="eg-item" data-eg="start" data-id="${l.id}">
        <span class="eg-icon">${l.icon}</span>
        <span class="eg-name">${l.name}<small>${l.level} · ${l.goal === 'mate' ? 'daj mat' : 'premeň pešiaka'}</small></span>
        <span class="eg-stars">${starStr(starsOf(l.id))}</span>
      </button>`).join('')}
    </div>`
}

function startLesson(id) {
  current = LESSONS.find(l => l.id === id)
  eGame = new Chess(current.fen)
  moves = 0
  finished = false
  thinking = false
  reqId++
  const m = $('endgameModal')
  m.innerHTML = `
    <div class="mx-head">
      <h3>${current.icon} ${current.name}</h3>
      <button class="mx-close" data-eg="close">✕</button>
    </div>
    <p class="mx-intro">💡 ${current.tip}</p>
    <div class="ct-bar">
      <span id="egMoves">Ťahy: 0</span>
      <span>⭐⭐⭐ do ${current.par[0]} · ⭐⭐ do ${current.par[1]}</span>
    </div>
    <div class="mx-board-wrap"><div id="egBoard"></div></div>
    <p id="egStatus" class="mx-result">Si na ťahu.</p>
    <div class="btn-row mx-buttons">
      <button data-eg="restart">🔄 Znova</button>
      <button data-eg="list">📋 Zoznam koncoviek</button>
    </div>`
  $('egBoard').style.width = Math.min(380, m.clientWidth - 40) + 'px'
  eBoard = Chessboard('egBoard', {
    position: current.fen,
    draggable: true,
    pieceTheme: p => pieceImageUrl(p),
    onDragStart: (src, piece) => canMove() && piece[0] === 'w',
    onDrop: handleDrop,
    onSnapEnd: () => eBoard.position(eGame.fen(), false),
  })
}

// ---------- ťahy klikaním aj ťahaním (rovnako ako na hlavnej šachovnici, viď board-input.js) ----------

let selected = null
const canMove = () => current && !finished && !thinking && eGame.turn() === 'w'
const sqEl = sq => document.querySelector('#egBoard .square-' + sq)

function clearSelection() {
  selected = null
  document.querySelectorAll('#egBoard .move-dot, #egBoard .move-dot-capture').forEach(el => el.remove())
  document.querySelectorAll('#egBoard .square-selected').forEach(el => el.classList.remove('square-selected'))
}

function select(sq) {
  clearSelection()
  selected = sq
  const el = sqEl(sq)
  if (el) el.classList.add('square-selected')
  eGame.moves({ square: sq, verbose: true }).forEach(m => {
    const t = sqEl(m.to)
    if (!t) return
    const dot = document.createElement('div')
    dot.className = m.captured ? 'move-dot-capture' : 'move-dot'
    t.appendChild(dot)
  })
}

function highlight(from, to) {
  document.querySelectorAll('#egBoard .square-55d63').forEach(el => { el.style.background = '' })
  ;[from, to].forEach(sq => { const el = sqEl(sq); if (el) el.style.background = '#f7ec74' })
}

// pustenie figúrky; pustenie na to isté políčko = klik na figúrku → výber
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
  const el = e.target.closest('#egBoard [data-square]')
  if (!el || !canMove()) return
  const sq = el.dataset.square
  const piece = eGame.get(sq)
  if (piece && piece.color === 'w') {
    if (selected === sq) clearSelection()
    else select(sq)
    return
  }
  if (!selected) return
  const from = selected
  clearSelection()
  if (playerMove(from, sq) !== 'snapback') eBoard.position(eGame.fen(), true)
}

function setStatus(html) { $('egStatus').innerHTML = html }

function playerMove(from, to) {
  const mv = eGame.move({ from, to, promotion: 'q' })
  if (!mv) return 'snapback'
  moves++
  highlight(mv.from, mv.to)
  $('egMoves').textContent = 'Ťahy: ' + moves
  soundCorrect()
  if (checkEnd(mv)) return
  thinking = true
  setStatus('🤖 Počítač premýšľa…')
  if (!worker) {
    worker = new Worker('js/ai-worker.js')
    worker.onmessage = e => {
      if (e.data.requestId !== reqId || !current) return
      thinking = false
      if (e.data.move) {
        const r = eGame.move(e.data.move)
        eBoard.position(eGame.fen(), true)
        if (r) highlight(r.from, r.to)
        if (r && r.captured) soundWrong()
      }
      if (!checkEnd(null)) setStatus('Si na ťahu.')
    }
  }
  worker.postMessage({ fen: eGame.fen(), depth: AI_DEPTH, requestId: ++reqId })
}

// vráti true, ak koncovka skončila
function checkEnd(lastPlayerMove) {
  if (current.goal === 'promote' && lastPlayerMove && lastPlayerMove.promotion && !eGame.in_stalemate()) return win()
  if (eGame.in_checkmate()) return eGame.turn() === 'b' ? win() : fail('Dostal si mat?! To sa v tejto koncovke nemalo stať.')
  if (eGame.in_stalemate()) return fail('😬 <b>Pat!</b> Čierny kráľ nemá kam ťahať a nie je v šachu — to je remíza.')
  if (eGame.insufficient_material()) return fail('Počítač ti vzal figúru — na mat už nemáš dosť materiálu.')
  if (eGame.in_draw()) return fail('Remíza opakovaním pozície alebo pravidlom 50 ťahov.')
  if (current.goal === 'promote' && !eGame.board().flat().some(p => p && p.type === 'p')) return fail('Pešiak padol — premena sa už nepodarí.')
  if (moves >= MAX_MOVES && lastPlayerMove) return fail('Došlo ' + MAX_MOVES + ' ťahov. Skús to rýchlejšie!')
  return false
}

function win() {
  finished = true
  const stars = moves <= current.par[0] ? 3 : moves <= current.par[1] ? 2 : 1
  const before = starsOf(current.id)
  let reward = ''
  if (stars > before) {
    const coins = (stars - before) * COINS_PER_STAR
    state.endgameStars[current.id] = stars
    addCoins(coins)
    saveAll()
    reward = ` · +${coins} 🪙`
  }
  soundSolved()
  launchConfetti(2000)
  setStatus(`🏆 <b>${current.goal === 'mate' ? 'Mat' : 'Premena'} za ${moves} ťahov!</b> ${starStr(stars)}${reward}` +
    (stars < 3 ? `<br><small>Na ⭐⭐⭐ treba najviac ${current.par[0]} ťahov.</small>` : ''))
  return true
}

function fail(msg) {
  finished = true
  soundWrong()
  setStatus('❌ ' + msg + ' Skús <b>🔄 Znova</b>.')
  return true
}

export function initEndgames() {
  $('endgameModal').addEventListener('click', e => {
    if (e.target.closest('#egBoard')) return handleClick(e)
    const b = e.target.closest('[data-eg]')
    if (!b) return
    const a = b.dataset.eg
    if (a === 'close') closeEndgames()
    else if (a === 'start') startLesson(b.dataset.id)
    else if (a === 'restart') startLesson(current.id)
    else if (a === 'list') renderList()
  })
}
