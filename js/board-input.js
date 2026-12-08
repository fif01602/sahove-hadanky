// Ovládanie ťahov — ťahaním aj klikaním:
//  - potiahnutie figúrky na iné políčko = ťah (chessboard.js zavolá handleDrop)
//  - klik na vlastnú figúrku ju vyberie a bodkami ukáže legálne ciele; chessboard.js
//    taký klik berie ako „potiahnutie na to isté políčko“, preto ho rieši handleDrop
//  - klik na cieľ (prázdne políčko alebo súperovu figúrku) = ťah (handleBoardClick)
// Overenie ťahu je v oboch prípadoch rovnaké — puzzle.js onDrop.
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
    const targetSquare = document.querySelector('#board .square-' + m.to)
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

// chessboard.js: začiatok ťahania. Ťahať sa dá len figúrky strany na ťahu
// a len keď to aktuálny režim dovolí (napr. nie v Detektívovi blunderov).
export function handleDragStart(source, piece) {
  if (onDragStart() === false) return false
  return piece.charAt(0) === game.turn()
}

// chessboard.js: pustenie figúrky.
export function handleDrop(source, target) {
  // Pustená na to isté políčko = klik na figúrku → výber (alebo zrušenie výberu)
  if (target === source) {
    const wasSelected = selectedSquare === source
    clearBoardSelection()
    if (!wasSelected) {
      selectedSquare = source
      const squareEl = document.querySelector('#board .square-' + source)
      if (squareEl) squareEl.classList.add('square-selected')
      showDotsFor(source)
    }
    return 'snapback'
  }
  clearBoardSelection()
  if (target === 'offboard') return 'snapback'
  return onDrop(source, target)
}

// chessboard.js: po dokončení animácie — zosúladí dosku so skutočným stavom hry
// (rošáda, premena, braní mimochodom, vrátenie zlého ťahu, ťah súpera...).
export function handleSnapEnd() {
  board.position(game.fen(), false)
}

export function initBoardInput() {
  document.getElementById('board').addEventListener('click', handleBoardClick)
}
