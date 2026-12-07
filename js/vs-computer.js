import { state, saveAll } from './state.js'
import { game, board } from './game-instance.js'
import { removeHighlights, highlightMove, updateTurn, applyFilter, loadRandomPuzzle } from './puzzle.js'
import { soundCorrect, soundSolved, soundWrong } from './audio.js'
import { addDiamonds } from './coins.js'
import { checkAchievements } from './achievements.js'

// Diamanty za výsledok podľa obtiažnosti počítača (prehra = nič).
const AI_DIAMOND_REWARDS = {
  1: { win: 3,  draw: 1 },
  2: { win: 5,  draw: 3 },
  3: { win: 10, draw: 5 },
}

// Minimax beží vo Web Workeri (js/ai-worker.js), nie na hlavnom vlákne —
// inak by ťažký výpočet (hĺbka 2-3) hlavné vlákno na chvíľu úplne
// zablokoval a animácia ťahu potom trhala.
const aiWorker = new Worker('js/ai-worker.js')
let pendingRequestId = 0

aiWorker.onmessage = e => {
  const { move, requestId } = e.data
  // Medzitým mohla začať nová hra / iná obtiažnosť — zastaranú odpoveď zahodíme.
  if (requestId !== pendingRequestId || !state.aiMode) return

  if (move) {
    game.move(move)
    board.position(game.fen(), true)
    highlightMove(move.from, move.to)
    if (move.captured) soundWrong(); else soundCorrect()
  }
  state.aiThinking = false
  updateTurn()
  updateMaterialDisplay()
  if (!checkAiGameOver()) {
    document.getElementById('status').innerHTML = ''
  }
}

const PIECE_SYMBOLS = {
  w: { p: '♙', n: '♘', b: '♗', r: '♖', q: '♕' },
  b: { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛' },
}
const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9 }
const STARTING_COUNTS = { p: 8, n: 2, b: 2, r: 2, q: 1 }
const PIECE_ORDER = ['q', 'r', 'b', 'n', 'p']

// Zajaté figúrky sa nepočítajú priebežne (to sa dá rozsynchronizovať),
// ale vždy nanovo z toho, čo reálne chýba na doske oproti štartu.
function getCapturedPieces() {
  const counts = { w: { p: 0, n: 0, b: 0, r: 0, q: 0 }, b: { p: 0, n: 0, b: 0, r: 0, q: 0 } }
  game.board().forEach(row => {
    row.forEach(sq => {
      if (!sq || sq.type === 'k') return
      counts[sq.color][sq.type]++
    })
  })

  const captured = { w: [], b: [] }
  for (const color of ['w', 'b']) {
    for (const type of PIECE_ORDER) {
      const missing = STARTING_COUNTS[type] - counts[color][type]
      for (let i = 0; i < missing; i++) captured[color].push(type)
    }
  }
  return captured
}

function updateMaterialDisplay() {
  const playerEl = document.getElementById('aiMaterialPlayer')
  const computerEl = document.getElementById('aiMaterialComputer')
  if (!playerEl || !computerEl) return

  const captured = getCapturedPieces()
  const opponentColor = state.aiPlayerColor === 'w' ? 'b' : 'w'
  // Zajaté súperove figúrky (opačnej farby ako hráč) = to, čo vzal hráč. A naopak.
  const capturedByPlayer = captured[opponentColor]
  const capturedByComputer = captured[state.aiPlayerColor]

  const valueOf = list => list.reduce((sum, t) => sum + PIECE_VALUES[t], 0)
  const advantage = valueOf(capturedByPlayer) - valueOf(capturedByComputer)

  const render = (list, color) => list
    .sort((a, b) => PIECE_VALUES[b] - PIECE_VALUES[a])
    .map(t => PIECE_SYMBOLS[color][t])
    .join(' ')

  playerEl.innerHTML = '🧑 Ty: ' + render(capturedByPlayer, opponentColor) +
    (advantage > 0 ? ' <b>+' + advantage + '</b>' : '')
  computerEl.innerHTML = '🤖 Počítač: ' + render(capturedByComputer, state.aiPlayerColor) +
    (advantage < 0 ? ' <b>+' + (-advantage) + '</b>' : '')
}

export function startAiMode() {
  if (state.dailyChallengeMode || state.puzzleRushMode || state.trainingMode || state.blunderMode || state.bossMode || state.mastersMode) return

  state.aiMode = true

  document.getElementById('aiInfo').style.display = 'block'
  document.getElementById('normalActions').style.display = 'none'
  document.getElementById('dailyBtn').style.display = 'none'
  document.getElementById('rushBtn').style.display = 'none'
  document.getElementById('survivalBtn').style.display = 'none'
  document.getElementById('trainingBtn').style.display = 'none'
  document.getElementById('blunderBtn').style.display = 'none'
  document.getElementById('aiBtn').style.display = 'none'

  document.getElementById('stats').style.display = 'none'
  document.getElementById('ratingGraph').style.display = 'none'
  document.getElementById('achievementsPanel').style.display = 'none'
  document.getElementById('historyPanel').style.display = 'none'
  document.getElementById('favoritesPanel').style.display = 'none'

  updateColorButtons()
  updateDifficultyButtons()
  newAiGame()
}

export function setAiColor(color) {
  state.aiPlayerColor = color
  saveAll()
  updateColorButtons()
  newAiGame()
}

export function setAiDifficulty(depth) {
  state.aiDifficulty = depth
  saveAll()
  updateDifficultyButtons()
  newAiGame()
}

export function newAiGame() {
  game.reset()
  board.orientation(state.aiPlayerColor === 'w' ? 'white' : 'black')
  board.position(game.fen(), true)
  removeHighlights()
  state.aiThinking = false
  document.getElementById('status').innerHTML = ''
  updateAiScoreLabel()
  updateMaterialDisplay()
  updateTurn()

  if (game.turn() !== state.aiPlayerColor) {
    triggerAiMove()
  }
}

export function isPlayerMoveAllowed() {
  return state.aiMode && !state.aiThinking && !game.game_over() && game.turn() === state.aiPlayerColor
}

export function handleAiPlayerMove(source, target) {
  const move = game.move({ from: source, to: target, promotion: 'q' })
  if (move === null) return 'snapback'

  soundCorrect()
  highlightMove(source, target)
  updateTurn()
  updateMaterialDisplay()

  if (checkAiGameOver()) return
  triggerAiMove()
}

function triggerAiMove() {
  state.aiThinking = true
  document.getElementById('status').innerHTML = '🤖 Počítač premýšľa...'
  pendingRequestId++
  aiWorker.postMessage({ fen: game.fen(), depth: state.aiDifficulty, requestId: pendingRequestId })
}

function checkAiGameOver() {
  if (!game.game_over()) return false

  let message
  if (game.in_checkmate()) {
    // Na ťahu (game.turn()) je strana, ktorá dostala mat.
    const winnerIsPlayer = game.turn() !== state.aiPlayerColor
    if (winnerIsPlayer) {
      state.aiWins++
      state.aiWinsByDifficulty[state.aiDifficulty] = (state.aiWinsByDifficulty[state.aiDifficulty] || 0) + 1
      if (state.aiPlayerColor === 'b') state.aiWinsAsBlack++
      const reward = AI_DIAMOND_REWARDS[state.aiDifficulty].win
      addDiamonds(reward)
      message = '🏆 Vyhral si! Dal si mat počítaču. 💎 +' + reward
      soundSolved()
    } else {
      state.aiLosses++
      message = '🤖 Prehral si — počítač ti dal mat.'
    }
  } else {
    state.aiDraws++
    const reward = AI_DIAMOND_REWARDS[state.aiDifficulty].draw
    addDiamonds(reward)
    message = '🤝 Remíza (' + drawReason() + '). 💎 +' + reward
  }

  saveAll()
  checkAchievements()
  document.getElementById('status').innerHTML = message
  updateAiScoreLabel()
  return true
}

function drawReason() {
  if (game.in_stalemate()) return 'pat'
  if (game.in_threefold_repetition()) return 'trojité opakovanie pozície'
  if (game.insufficient_material()) return 'nedostatok materiálu na mat'
  return '50 ťahov bez posunu pešiaka/braní'
}

function updateAiScoreLabel() {
  const el = document.getElementById('aiScoreLabel')
  if (!el) return
  el.innerHTML = '🏆 Výhry: ' + state.aiWins + ' · Prehry: ' + state.aiLosses + ' · Remízy: ' + state.aiDraws
}

function updateColorButtons() {
  document.querySelectorAll('[data-action="aiSetColor"]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.color === state.aiPlayerColor)
  })
}

function updateDifficultyButtons() {
  document.querySelectorAll('[data-action="aiSetDifficulty"]').forEach(btn => {
    btn.classList.toggle('active', parseInt(btn.dataset.depth, 10) === state.aiDifficulty)
  })
  const r = AI_DIAMOND_REWARDS[state.aiDifficulty]
  const el = document.getElementById('aiRewardLabel')
  if (el) el.textContent = '💎 Odmena: výhra +' + r.win + ' · remíza +' + r.draw
}

export function exitAiMode() {
  state.aiMode = false
  state.aiThinking = false

  document.getElementById('aiInfo').style.display = 'none'
  document.getElementById('normalActions').style.display = 'flex'
  document.getElementById('dailyBtn').style.display = 'inline-block'
  document.getElementById('rushBtn').style.display = 'inline-block'
  document.getElementById('survivalBtn').style.display = 'inline-block'
  document.getElementById('trainingBtn').style.display = 'inline-block'
  document.getElementById('blunderBtn').style.display = 'inline-block'
  document.getElementById('aiBtn').style.display = 'inline-block'

  saveAll()
  applyFilter()
  loadRandomPuzzle()
}
