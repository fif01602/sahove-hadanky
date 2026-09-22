// Jednoduché šachové AI — minimax s alfa-beta orezávaním. Žiadny externý
// engine (napr. Stockfish), takže appka ostáva plne offline a nič sa
// nemusí sťahovať. Hráva slabšie ako skutočný engine, ale primerane
// na tréning proti "niekomu".

const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 }
const CENTER_SQUARES = new Set(['d4', 'd5', 'e4', 'e5'])

function evaluateBoard(chess) {
  if (chess.in_checkmate()) {
    // Na ťahu je strana, ktorá dostala mat → prehráva.
    return chess.turn() === 'w' ? -100000 : 100000
  }
  if (chess.in_draw() || chess.in_stalemate() || chess.in_threefold_repetition()) return 0

  const rows = chess.board()
  let score = 0
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = rows[r][c]
      if (!sq) continue
      let value = PIECE_VALUES[sq.type]
      const file = 'abcdefgh'[c]
      const rank = 8 - r
      if (CENTER_SQUARES.has(file + rank)) value += 10
      score += sq.color === 'w' ? value : -value
    }
  }
  return score
}

// `moves` je vždy čerstvo alokované pole z chess.moves({verbose:true}),
// nikdy nie zdieľané — netreba ho pred zoradením kopírovať. Táto funkcia
// sa volá pri KAŽDOM uzle minimax stromu (tisícky-krát pri hĺbke 3), takže
// zbytočná kópia = veľa odpadu pre garbage collector presne v čase,
// keď sa hneď potom spúšťa animácia ťahu.
function orderMoves(moves) {
  return moves.sort((a, b) => (b.captured ? 1 : 0) - (a.captured ? 1 : 0))
}

function minimax(chess, depth, alpha, beta, maximizing) {
  if (depth === 0 || chess.game_over()) {
    return evaluateBoard(chess)
  }

  const moves = orderMoves(chess.moves({ verbose: true }))

  if (maximizing) {
    let best = -Infinity
    for (const m of moves) {
      chess.move(m)
      best = Math.max(best, minimax(chess, depth - 1, alpha, beta, false))
      chess.undo()
      alpha = Math.max(alpha, best)
      if (beta <= alpha) break
    }
    return best
  }

  let best = Infinity
  for (const m of moves) {
    chess.move(m)
    best = Math.min(best, minimax(chess, depth - 1, alpha, beta, true))
    chess.undo()
    beta = Math.min(beta, best)
    if (beta <= alpha) break
  }
  return best
}

// Nájde najlepší ťah pre stranu na ťahu v danej pozícii `chess`.
// `depth` = počet ďalších polťahov, ktoré AI dopredu prehľadá (1-3).
// Medzi ťahmi blízkymi najlepšiemu skóre vyberá náhodne, aby AI
// nehralo úplne robotický vždy identicky v rovnakej pozícii.
export function findBestMove(chess, depth) {
  const moves = orderMoves(chess.moves({ verbose: true }))
  if (moves.length === 0) return null

  const maximizing = chess.turn() === 'w'
  const scored = moves.map(m => {
    chess.move(m)
    const score = minimax(chess, Math.max(depth - 1, 0), -Infinity, Infinity, !maximizing)
    chess.undo()
    return { move: m, score }
  })

  scored.sort((a, b) => maximizing ? b.score - a.score : a.score - b.score)

  const bestScore = scored[0].score
  const epsilon = 20 // ~0.2 pešiaka tolerancia pre "rovnako dobré" ťahy
  const topMoves = scored.filter(s => Math.abs(s.score - bestScore) <= epsilon)

  return topMoves[Math.floor(Math.random() * topMoves.length)].move
}
