import { state, saveAll } from './state.js'
import { game, board } from './game-instance.js'
import { removeHighlights, updateTurn, updateRating, startTimer } from './puzzle.js'
import { updateFavoriteButton } from './favorites.js'

export function addToHistory(correct) {
  state.puzzleHistory.unshift({
    rating: state.currentPuzzle.rating,
    fen: state.currentPuzzle.fen,
    moves: state.currentPuzzle.moves,
    time: state.timer,
    correct: correct
  })
  if (state.puzzleHistory.length > 10) state.puzzleHistory.pop()
  saveAll()
  if (document.getElementById('historyPanel').style.display === 'block') {
    renderHistory()
  }
}

export function renderHistory() {
  const el = document.getElementById('historyList')
  if (!el) return

  if (state.puzzleHistory.length === 0) {
    el.innerHTML = '<p style="color:rgba(255,255,255,0.5);text-align:center;">Zatiaľ žiadna história</p>'
    return
  }

  el.innerHTML = state.puzzleHistory.map((p, i) => `
    <div class="history-item ${p.correct ? 'history-correct' : 'history-wrong'}">
      <div class="history-info">
        <span class="history-result">${p.correct ? '✅' : '❌'}</span>
        <span class="history-rating">⭐ ${p.rating}</span>
        <span class="history-time">⏱ ${p.time}s</span>
      </div>
      <button class="history-btn" data-action="replayPuzzle" data-arg="${i}">🔄 Znovu</button>
    </div>
  `).join('')
}

export function toggleHistory() {
  const el = document.getElementById('historyPanel')
  if (el.style.display === 'none' || el.style.display === '') {
    el.style.display = 'block'
    renderHistory()
  } else {
    el.style.display = 'none'
  }
}

export function replayPuzzle(index) {
  const p = state.puzzleHistory[index]
  if (!p) return

  state.currentPuzzle = { fen: p.fen, moves: p.moves, rating: p.rating }
  state.currentMoveIndex = 0
  state.hintUsedThisPuzzle = false
  state.hintTaken = false
  state.mistakeTaken = false
  state.solutionShown = false
  state.puzzleSolved = false

  game.load(state.currentPuzzle.fen)
  board.orientation(game.turn() === 'w' ? 'white' : 'black')
  board.position(game.fen(), true)
  removeHighlights()

  document.getElementById('status').innerHTML = '🔄 Opakuješ puzzle z histórie'
  document.getElementById('refreshBtn').style.display = 'none'
  document.getElementById('solutionBtn').style.display = 'none'
  document.getElementById('historyPanel').style.display = 'none'

  updateTurn()
  updateRating()
  updateFavoriteButton()
  startTimer()
}
