// Zdieľaná inštancia šachovej hry a šachovnice — bez závislostí na iných moduloch,
// aby ju mohol importovať ktorýkoľvek modul bez cyklických importov.
export const game = new Chess()

export let board = null

export function initBoard(onDropHandler, onDragStartHandler, onSnapEndHandler) {
  board = Chessboard('board', {
    // Ťahy sa robia ťahaním aj klikaním — obe rieši js/board-input.js.
    draggable: true,
    position: 'start',
    pieceTheme: 'img/chesspieces/wikipedia/{piece}.png',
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
