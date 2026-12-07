// Zdieľaná inštancia šachovej hry a šachovnice — bez závislostí na iných moduloch,
// aby ju mohol importovať ktorýkoľvek modul bez cyklických importov.
export const game = new Chess()

export let board = null

// Sada figúrok z obchodu: 'classic' = obrázky z Wikipédie, inak SVG v img/chesspieces/<sada>/
let pieceSet = 'classic'
export const pieceImageUrl = (piece, set = pieceSet) =>
  set === 'classic' ? `img/chesspieces/wikipedia/${piece}.png` : `img/chesspieces/${set}/${piece}.svg`

export function setPieceSet(set) {
  if (set === pieceSet) return
  pieceSet = set
  if (board) board.position(board.position(), false) // prekreslí figúrky s novými obrázkami
}

export function initBoard(onDropHandler, onDragStartHandler, onSnapEndHandler) {
  board = Chessboard('board', {
    // Ťahy sa robia ťahaním aj klikaním — obe rieši js/board-input.js.
    draggable: true,
    position: 'start',
    pieceTheme: piece => pieceImageUrl(piece),
    moveSpeed: 300,
    snapSpeed: 150,
    snapbackSpeed: 200,
    appearSpeed: 200,
    onDragStart: onDragStartHandler,
    onDrop: onDropHandler,
    onSnapEnd: onSnapEndHandler
  })
  return board
}
