import { state, saveAll } from './state.js'
import { game, board } from './game-instance.js'
import { removeHighlights, updateTurn, updateRating, startTimer } from './puzzle.js'

function isFavorite(fen) {
  return state.favoritePuzzles.some(p => p.fen === fen)
}

export function updateFavoriteButton() {
  const btn = document.getElementById('favoriteBtn')
  if (!btn || !state.currentPuzzle) return
  const active = isFavorite(state.currentPuzzle.fen)
  btn.classList.toggle('active', active)
  btn.textContent = active ? '★ Obľúbené' : '☆ Uložiť do obľúbených'
}

export function toggleFavorite() {
  if (!state.currentPuzzle) return
  const fen = state.currentPuzzle.fen

  if (isFavorite(fen)) {
    state.favoritePuzzles = state.favoritePuzzles.filter(p => p.fen !== fen)
  } else {
    state.favoritePuzzles.unshift({
      fen: state.currentPuzzle.fen,
      moves: state.currentPuzzle.moves,
      rating: state.currentPuzzle.rating,
      theme: state.currentPuzzle.theme
    })
  }

  saveAll()
  updateFavoriteButton()
  if (document.getElementById('favoritesPanel').style.display === 'block') {
    renderFavorites()
  }
}

export function renderFavorites() {
  const el = document.getElementById('favoritesList')
  if (!el) return

  if (state.favoritePuzzles.length === 0) {
    el.innerHTML = '<p style="color:rgba(255,255,255,0.5);text-align:center;">Zatiaľ žiadne obľúbené puzzle</p>'
    return
  }

  el.innerHTML = state.favoritePuzzles.map((p, i) => `
    <div class="history-item">
      <div class="history-info">
        <span class="history-rating">⭐ ${p.rating}</span>
        ${p.theme ? '<span class="theme-tag">' + p.theme.split(' ')[0] + '</span>' : ''}
      </div>
      <div class="favorite-actions">
        <button class="history-btn" data-action="playFavorite" data-arg="${i}">▶ Hrať</button>
        <button class="history-btn" data-action="removeFavorite" data-arg="${i}">🗑</button>
      </div>
    </div>
  `).join('')
}

export function toggleFavoritesPanel() {
  const el = document.getElementById('favoritesPanel')
  if (el.style.display === 'none' || el.style.display === '') {
    el.style.display = 'block'
    renderFavorites()
  } else {
    el.style.display = 'none'
  }
}

export function playFavorite(index) {
  const p = state.favoritePuzzles[index]
  if (!p) return

  state.currentPuzzle = { fen: p.fen, moves: p.moves, rating: p.rating, theme: p.theme }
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

  document.getElementById('status').innerHTML = '⭐ Hráš obľúbené puzzle'
  document.getElementById('refreshBtn').style.display = 'none'
  document.getElementById('solutionBtn').style.display = 'none'
  document.getElementById('favoritesPanel').style.display = 'none'

  updateTurn()
  updateRating()
  updateFavoriteButton()
  startTimer()
}

export function removeFavorite(index) {
  state.favoritePuzzles.splice(index, 1)
  saveAll()
  renderFavorites()
  updateFavoriteButton()
}
