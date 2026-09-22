import { state, saveAll } from './state.js'
import { game, board } from './game-instance.js'
import { removeHighlights, highlightMove, updateTurn, applyFilter, loadRandomPuzzle } from './puzzle.js'
import { soundCorrect, soundSolved, soundWrong } from './audio.js'
import { findBestMove } from './chess-ai.js'

export function startAiMode() {
  if (state.dailyChallengeMode || state.puzzleRushMode || state.trainingMode || state.blunderMode) return

  state.aiMode = true

  document.getElementById('aiInfo').style.display = 'block'
  document.getElementById('normalActions').style.display = 'none'
  document.getElementById('dailyBtn').style.display = 'none'
  document.getElementById('rushBtn').style.display = 'none'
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

  if (checkAiGameOver()) return
  triggerAiMove()
}

function triggerAiMove() {
  state.aiThinking = true
  document.getElementById('status').innerHTML = '🤖 Počítač premýšľa...'

  // Malé oneskorenie, aby sa stihol prekresliť status skôr, než minimax
  // (synchrónne, blokujúco) začne počítať.
  setTimeout(() => {
    const move = findBestMove(game, state.aiDifficulty)
    if (move) {
      game.move(move)
      board.position(game.fen(), true)
      highlightMove(move.from, move.to)
      if (move.captured) soundWrong(); else soundCorrect()
    }
    state.aiThinking = false
    updateTurn()
    if (!checkAiGameOver()) {
      document.getElementById('status').innerHTML = ''
    }
  }, 50)
}

function checkAiGameOver() {
  if (!game.game_over()) return false

  let message
  if (game.in_checkmate()) {
    // Na ťahu (game.turn()) je strana, ktorá dostala mat.
    const winnerIsPlayer = game.turn() !== state.aiPlayerColor
    if (winnerIsPlayer) {
      state.aiWins++
      message = '🏆 Vyhral si! Dal si mat počítaču.'
      soundSolved()
    } else {
      state.aiLosses++
      message = '🤖 Prehral si — počítač ti dal mat.'
    }
  } else {
    state.aiDraws++
    message = '🤝 Remíza (' + drawReason() + ').'
  }

  saveAll()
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
}

export function exitAiMode() {
  state.aiMode = false
  state.aiThinking = false

  document.getElementById('aiInfo').style.display = 'none'
  document.getElementById('normalActions').style.display = 'flex'
  document.getElementById('dailyBtn').style.display = 'inline-block'
  document.getElementById('rushBtn').style.display = 'inline-block'
  document.getElementById('trainingBtn').style.display = 'inline-block'
  document.getElementById('blunderBtn').style.display = 'inline-block'
  document.getElementById('aiBtn').style.display = 'inline-block'

  saveAll()
  applyFilter()
  loadRandomPuzzle()
}
