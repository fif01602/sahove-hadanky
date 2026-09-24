// Ovládanie ťahov klikaním namiesto ťahania: klik na figúrku zvýrazní
// políčko a vyznačí bodkami všetky legálne ciele, klik na bodku (alebo
// inam) sa pokúsi o ťah. Doska sama osebe (chessboard.js) nemá vstavané
// "klik na políčko" — vyžíva sa preto rovnaká logika overenia ťahu
// (onDrop), akú predtým volalo ťahanie, len teraz ju voláme priamo.
import { game, board } from './game-instance.js'
import { onDrop, onDragStart } from './puzzle.js'

let selectedSquare = null

function squareNameFromElement(el) {
  const cls = [...el.classList].find(c => /^square-[a-h][1-8]$/.test(c))
  return cls ? cls.replace('square-', '') : null
}

function clearDots() {
  document.querySelectorAll('.move-dot, .move-dot-capture').forEach(el => el.remove())
}

export function clearBoardSelection() {
  selectedSquare = null
  clearDots()
  document.querySelectorAll('.square-selected').forEach(el => el.classList.remove('square-selected'))
}

function showDotsFor(square) {
  game.moves({ square, verbose: true }).forEach(m => {
    const targetSquare = document.querySelector('.square-' + m.to)
    if (!targetSquare) return
    const dot = document.createElement('div')
    dot.className = m.captured ? 'move-dot-capture' : 'move-dot'
    targetSquare.appendChild(dot)
  })
}

function handleBoardClick(e) {
  const squareEl = e.target.closest('[class*="square-"]')
  if (!squareEl) return
  if (onDragStart() === false) return

  const square = squareNameFromElement(squareEl)
  if (!square) return

  const piece = game.get(square)
  const isOwnPiece = piece && piece.color === game.turn()

  if (selectedSquare === square) {
    clearBoardSelection()
    return
  }

  if (selectedSquare && !isOwnPiece) {
    const from = selectedSquare
    clearBoardSelection()
    onDrop(from, square)
    board.position(game.fen(), true)
    return
  }

  clearBoardSelection()
  if (isOwnPiece) {
    selectedSquare = square
    squareEl.classList.add('square-selected')
    showDotsFor(square)
  }
}

export function initBoardInput() {
  document.getElementById('board').addEventListener('click', handleBoardClick)
}
