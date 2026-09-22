// Zdieľaná inštancia šachovej hry a šachovnice — bez závislostí na iných moduloch,
// aby ju mohol importovať ktorýkoľvek modul bez cyklických importov.
export const game = new Chess()

export let board = null

export function initBoard(onDropHandler, onDragStartHandler) {
  board = Chessboard('board', {
    draggable: true,
    position: 'start',
    pieceTheme: 'img/chesspieces/wikipedia/{piece}.png',
    moveSpeed: 500,
    snapSpeed: 150,
    snapbackSpeed: 250,
    appearSpeed: 300,
    onDragStart: onDragStartHandler,
    onDrop: onDropHandler
  })
  return board
}
