// ⚔️ BLITZ DUEL 1 vs 1 cez odkaz — bez servera.
// Vyzývateľ vyrieši 10 úloh na čas a pošle odkaz ?duel=KÓD. V kóde je seed
// (ktoré úlohy), obtiažnosť a jeho výsledok. Kamarát dostane presne tie isté
// úlohy (rovnaký seed → rovnaký výber z puzzles.json) a appka porovná skóre:
// viac vyriešených vyhráva, pri zhode rozhoduje kratší čas.

import { state, saveAll } from './state.js'
import { pieceImageUrl } from './game-instance.js'
import { addCoins } from './coins.js'
import { soundCorrect, soundWrong, soundSolved } from './audio.js'
import { launchConfetti } from './confetti.js'
import { checkAchievements } from './achievements.js'
import { isRivalsReleased } from './rivals.js' // vychádza v tom istom update (12. 12.)
import { inviteParam } from './invite.js'

const SITE_URL = 'https://fif01602.github.io/sahove-hadanky/'
const PUZZLES = 10
const TIME_LIMIT = 180 // sekúnd na celý duel
const COINS_PER_SOLVED = 2
const WIN_BONUS = 10
const BANDS = [
  { id: 0, icon: '🟢', name: 'Ľahký', lo: 600, hi: 1200 },
  { id: 1, icon: '🟡', name: 'Stredný', lo: 1200, hi: 1600 },
  { id: 2, icon: '🔴', name: 'Ťažký', lo: 1600, hi: 2100 },
]

const $ = id => document.getElementById(id)
let run = null        // { seed, band, puzzles, i, results[], start, game, board, moveIndex, over, challenge }
let timerId = null
let pendingChallenge = null

export const isDuelReleased = isRivalsReleased

export function updateDuelButton() {
  const b = $('duelBtn')
  if (b) b.style.display = isDuelReleased() ? '' : 'none'
}

// ---------- kód duelu ----------

// seed-b-skóre-sekundy-meno  (napr. k3j9x-1-7-134-Filip)
function encodeChallenge(seed, band, score, secs) {
  const name = (state.profileName || 'Hráč').replace(/[^\p{L}\p{N} _.]/gu, '').slice(0, 16) || 'Hráč'
  return `${seed.toString(36)}-${band}-${score}-${secs}-${encodeURIComponent(name)}`
}

function decodeChallenge(code) {
  const m = /^([0-9a-z]{1,8})-([0-2])-(\d{1,2})-(\d{1,3})-(.{1,80})$/.exec(code || '')
  if (!m) return null
  const score = +m[3], secs = +m[4]
  if (score > PUZZLES || secs > TIME_LIMIT) return null
  let name
  try { name = decodeURIComponent(m[5]).slice(0, 16) } catch { return null }
  return { seed: parseInt(m[1], 36), band: +m[2], score, secs, name }
}

// ---------- výber úloh podľa seedu ----------

function rng(seed) { // mulberry32
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pickPuzzles(seed, bandId) {
  const band = BANDS[bandId]
  const pool = state.allPuzzles.filter(p => {
    const r = parseInt(p.rating, 10)
    return r >= band.lo && r < band.hi && p.moves.length <= 5
  })
  const rand = rng(seed)
  const out = []
  const used = new Set()
  while (out.length < PUZZLES && used.size < pool.length) {
    const k = Math.floor(rand() * pool.length)
    if (used.has(k)) continue
    used.add(k)
    out.push(pool[k])
  }
  return out
}

// ---------- otvorenie / zatvorenie ----------

export function openDuel() {
  if (!isDuelReleased()) return
  $('duelModal').classList.add('open')
  $('duelBackdrop').classList.add('open')
  if (pendingChallenge) renderChallenge(pendingChallenge)
  else renderMenu()
}

export function closeDuel() {
  stopTimer()
  run = null
  $('duelModal').classList.remove('open')
  $('duelBackdrop').classList.remove('open')
}

// Zavolá main.js po načítaní puzzles.json — ak prišiel odkaz ?duel=…, otvorí výzvu.
export function checkDuelLink() {
  const code = new URLSearchParams(location.search).get('duel')
  if (!code || !isDuelReleased()) return
  const ch = decodeChallenge(code)
  if (!ch) return
  pendingChallenge = ch
  // odkaz z adresy zmažeme, aby sa po obnovení stránky výzva neotvárala znova
  const url = new URL(location.href)
  url.searchParams.delete('duel')
  history.replaceState(null, '', url)
  openDuel()
}

const head = title => `
  <div class="mx-head">
    <h3>${title}</h3>
    <button class="mx-close" data-duel="close">✕</button>
  </div>`

const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

function renderMenu() {
  pendingChallenge = null
  $('duelModal').innerHTML = head('⚔️ Blitz duel') + `
    <p class="mx-intro">Vyrieš <b>${PUZZLES} úloh</b> za <b>${fmt(TIME_LIMIT)}</b> a pošli kamarátovi odkaz.
      Dostane presne tie isté úlohy — kto vyrieši viac (pri zhode kto je rýchlejší), vyhráva!</p>
    <div class="duel-stats">⚔️ Duelov: ${state.duelsPlayed} · 🏆 Vyhraté výzvy: ${state.duelWins}</div>
    <div class="quest-group-label">Vytvoriť duel</div>
    <div class="duel-bands">${BANDS.map(b => `
      <button class="eg-item" data-duel="create" data-band="${b.id}">
        <span class="eg-icon">${b.icon}</span>
        <span class="eg-name">${b.name}<small>úlohy ${b.lo}–${b.hi}</small></span>
      </button>`).join('')}
    </div>
    <div class="quest-group-label">Mám odkaz od kamaráta</div>
    <div class="duel-code">
      <input id="duelCodeInput" placeholder="Vlož odkaz alebo kód" autocomplete="off">
      <button data-duel="join">Prijať</button>
    </div>
    <p id="duelMsg" class="mx-result"></p>`
}

function renderChallenge(ch) {
  const band = BANDS[ch.band]
  $('duelModal').innerHTML = head('⚔️ Výzva na duel') + `
    <div class="duel-vs">
      <div class="duel-big">🤺</div>
      <p><b>${esc(ch.name)}</b> ťa vyzýva na Blitz duel!</p>
      <p>${band.icon} ${band.name} · ${PUZZLES} úloh · ${fmt(TIME_LIMIT)}</p>
      <p class="duel-score">Výsledok súpera: <b>${ch.score}/${PUZZLES}</b> za <b>${fmt(ch.secs)}</b></p>
    </div>
    <div class="btn-row mx-buttons">
      <button class="mx-primary" data-duel="accept">⚔️ Prijať výzvu</button>
      <button data-duel="menu">Späť</button>
    </div>`
}

const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

// ---------- hra ----------

function startDuel(seed, bandId, challenge) {
  const puzzles = pickPuzzles(seed, bandId)
  if (puzzles.length < PUZZLES) {
    $('duelModal').innerHTML = head('⚔️ Blitz duel') + '<p>Úlohy sa ešte načítavajú, skús to o chvíľu.</p>'
    return
  }
  run = { seed, band: bandId, puzzles, i: 0, results: [], start: Date.now(), over: false, challenge }
  const m = $('duelModal')
  m.innerHTML = head(`⚔️ Blitz duel · ${BANDS[bandId].icon} ${BANDS[bandId].name}`) + `
    <div class="ct-bar">
      <span id="duelProgress"></span>
      <span id="duelTimer" class="duel-timer">⏱ ${fmt(TIME_LIMIT)}</span>
    </div>
    <div id="duelDots" class="duel-dots"></div>
    <div class="mx-board-wrap"><div id="duelBoard"></div></div>
    <p id="duelStatus" class="mx-result"></p>
    <div class="btn-row mx-buttons"><button data-duel="skip">⏭ Preskočiť úlohu</button></div>`
  $('duelBoard').style.width = Math.min(380, m.clientWidth - 40) + 'px'
  run.board = Chessboard('duelBoard', {
    draggable: true,
    pieceTheme: p => pieceImageUrl(p),
    onDragStart: (src, piece) => canMove() && piece[0] === run.game.turn(),
    onDrop: handleDrop,
    onSnapEnd: () => run && run.board.position(run.game.fen(), false),
  })
  loadPuzzle()
  stopTimer()
  timerId = setInterval(tick, 250)
}

function elapsed() { return Math.min(TIME_LIMIT, Math.floor((Date.now() - run.start) / 1000)) }

function tick() {
  if (!run || run.over) return stopTimer()
  const left = TIME_LIMIT - elapsed()
  const t = $('duelTimer')
  if (t) {
    t.textContent = '⏱ ' + fmt(left)
    t.classList.toggle('low', left <= 20)
  }
  if (left <= 0) finish()
}

function stopTimer() { clearInterval(timerId); timerId = null }

function renderProgress() {
  $('duelProgress').textContent = `Úloha ${Math.min(run.i + 1, PUZZLES)}/${PUZZLES}`
  $('duelDots').innerHTML = Array.from({ length: PUZZLES }, (_, k) =>
    `<span class="duel-dot ${run.results[k] === true ? 'ok' : run.results[k] === false ? 'bad' : k === run.i ? 'cur' : ''}"></span>`).join('')
}

function loadPuzzle() {
  const p = run.puzzles[run.i]
  run.game = new Chess(p.fen)
  run.moveIndex = 0
  clearSelection()
  run.board.orientation(run.game.turn() === 'w' ? 'white' : 'black')
  run.board.position(p.fen, false)
  highlight(null, null)
  setStatus(`${run.game.turn() === 'w' ? '⚪ Biely' : '⚫ Čierny'} je na ťahu — nájdi najlepší ťah!`)
  renderProgress()
}

const canMove = () => run && !run.over && run.game && run.moveIndex % 2 === 0
const sqEl = sq => document.querySelector('#duelBoard .square-' + sq)
function setStatus(h) { const el = $('duelStatus'); if (el) el.innerHTML = h }

function highlight(from, to) {
  document.querySelectorAll('#duelBoard .square-55d63').forEach(el => { el.style.background = '' })
  ;[from, to].forEach(sq => { const el = sq && sqEl(sq); if (el) el.style.background = '#f7ec74' })
}

let selected = null
function clearSelection() {
  selected = null
  document.querySelectorAll('#duelBoard .move-dot, #duelBoard .move-dot-capture').forEach(el => el.remove())
  document.querySelectorAll('#duelBoard .square-selected').forEach(el => el.classList.remove('square-selected'))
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
  const el = e.target.closest('#duelBoard [data-square]')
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
  // Mat iným ťahom je tiež správne riešenie.
  if (uci !== expected && !run.game.in_checkmate()) {
    run.game.undo()
    soundWrong()
    return nextPuzzle(false, '❌ Nesprávny ťah — ide sa ďalej.')
  }
  highlight(mv.from, mv.to)
  run.moveIndex++
  if (run.moveIndex >= p.moves.length || run.game.in_checkmate()) {
    soundSolved()
    return nextPuzzle(true, '✅ Správne!')
  }
  soundCorrect()
  // odpoveď súpera z riešenia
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

function nextPuzzle(ok, msg) {
  run.results[run.i] = ok
  run.i++
  setStatus(msg)
  if (run.i >= PUZZLES) { finish(); return 'snapback' }
  const idx = run.i
  setTimeout(() => { if (run && !run.over && run.i === idx) loadPuzzle() }, ok ? 500 : 700)
  renderProgress()
  return ok ? undefined : 'snapback'
}

// ---------- koniec ----------

function finish() {
  if (!run || run.over) return
  run.over = true
  stopTimer()
  const score = run.results.filter(Boolean).length
  const secs = elapsed()
  const coins = score * COINS_PER_SOLVED
  state.duelsPlayed++
  if (score === PUZZLES) state.duelPerfect++
  let verdict = ''
  const ch = run.challenge
  let bonus = 0
  if (ch) {
    const won = score > ch.score || (score === ch.score && secs < ch.secs)
    const draw = score === ch.score && secs === ch.secs
    if (won) { state.duelWins++; bonus = WIN_BONUS }
    verdict = `
      <div class="duel-compare">
        <div class="${won ? 'win' : ''}"><b>Ty</b><span>${score}/${PUZZLES}</span><small>${fmt(secs)}</small></div>
        <div class="duel-vs-mark">vs</div>
        <div class="${!won && !draw ? 'win' : ''}"><b>${esc(ch.name)}</b><span>${ch.score}/${PUZZLES}</span><small>${fmt(ch.secs)}</small></div>
      </div>
      <p class="duel-verdict">${won ? '🏆 Vyhral si duel!' : draw ? '🤝 Remíza!' : '😤 Tentoraz vyhral ' + esc(ch.name) + '.'}</p>`
    if (won) launchConfetti(2000)
  }
  addCoins(coins + bonus)
  saveAll()
  checkAchievements()

  const code = encodeChallenge(run.seed, run.band, score, secs)
  run.shareText = ch
    ? `⚔️ Blitz duel: ${esc(ch.name)} ${ch.score}/${PUZZLES} (${fmt(ch.secs)}) vs ja ${score}/${PUZZLES} (${fmt(secs)})\nZahraj si tie isté úlohy: ${SITE_URL}?duel=${code}${inviteParam()}`
    : `⚔️ Vyzývam ťa na Blitz duel v Šachových úlohách!\nMám ${score}/${PUZZLES} za ${fmt(secs)} — prekonáš ma?\n${SITE_URL}?duel=${code}${inviteParam()}`

  $('duelModal').innerHTML = head('⚔️ Koniec duelu') + `
    <div class="duel-final">${score}/${PUZZLES}</div>
    <p>⏱ ${fmt(secs)} · 🪙 +${coins + bonus}${bonus ? ` (z toho ${bonus} za výhru)` : ''}</p>
    <div class="duel-dots">${run.results.concat(Array(PUZZLES - run.results.length).fill(false)).map(r => `<span class="duel-dot ${r ? 'ok' : 'bad'}"></span>`).join('')}</div>
    ${verdict}
    <p class="mx-intro">${ch ? 'Pošli výsledok späť — aj s odkazom, aby si to mohol zahrať ďalší kamarát.' : 'Pošli odkaz kamarátovi. Dostane tie isté úlohy a uvidí tvoj výsledok.'}</p>
    <div class="btn-row mx-buttons">
      <button class="mx-primary" data-duel="share">📤 ${ch ? 'Zdieľať výsledok' : 'Poslať výzvu'}</button>
      <button data-duel="menu">🏠 Menu duelu</button>
    </div>
    <p id="duelMsg" class="mx-result"></p>`
}

async function share(btn) {
  const text = run.shareText
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ text }); return } catch (e) { if (e.name === 'AbortError') return }
  }
  try {
    await navigator.clipboard.writeText(text)
    $('duelMsg').textContent = '✅ Skopírované — vlož to kamarátovi do správy.'
  } catch {
    window.prompt('Skopíruj výzvu (Ctrl+C):', text)
  }
}

function join() {
  const raw = ($('duelCodeInput').value || '').trim()
  let code = raw
  const m = /[?&]duel=([^&\s]+)/.exec(raw)
  if (m) code = decodeURIComponent(m[1])
  const ch = decodeChallenge(code)
  if (!ch) { $('duelMsg').textContent = '❌ Tento odkaz nevyzerá ako výzva na duel.'; return }
  pendingChallenge = ch
  renderChallenge(ch)
}

export function initDuel() {
  updateDuelButton()
  $('duelModal').addEventListener('click', e => {
    if (e.target.closest('#duelBoard')) return handleClick(e)
    const b = e.target.closest('[data-duel]')
    if (!b) return
    const a = b.dataset.duel
    if (a === 'close') closeDuel()
    else if (a === 'menu') { stopTimer(); run = null; renderMenu() }
    else if (a === 'create') startDuel(Math.floor(Math.random() * 2 ** 31), +b.dataset.band, null)
    else if (a === 'accept') { const ch = pendingChallenge; pendingChallenge = null; startDuel(ch.seed, ch.band, ch) }
    else if (a === 'join') join()
    else if (a === 'share') share(b)
    else if (a === 'skip' && run && !run.over) nextPuzzle(false, '⏭ Preskočené.')
  })
  $('duelModal').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'duelCodeInput') join() })
}
