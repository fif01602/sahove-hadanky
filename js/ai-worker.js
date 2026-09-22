// Web Worker — minimax beží na samostatnom vlákne, mimo hlavného vlákna
// prehliadača. Predošlý pokus (setTimeout pred animáciou) len časoval
// vec okolo GC pauzy po veľkej alokačnej dávke, čo bolo krehké. Keď
// výpočet beží úplne mimo hlavného vlákna, hlavné vlákno nikdy nezamrzne
// a animácia ťahu nemá s čím kolidovať.
//
// Klasický (nie ES modulový) worker, aby sa dal jednoducho cez
// importScripts() natiahnuť chess.min.js (definuje globálny Chess).
importScripts('chess.min.js')

const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 }
const CENTER_SQUARES = new Set(['d4', 'd5', 'e4', 'e5'])

function evaluateBoard(chess) {
  if (chess.in_checkmate()) {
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

function orderMoves(moves) {
  return moves.sort((a, b) => (b.captured ? 1 : 0) - (a.captured ? 1 : 0))
}

// `deadline` (Date.now() timestamp) sa kontroluje aj vnútri rekurzie —
// nielen medzi ťahmi na najvyššej úrovni — inak by aj JEDNA vetva pri
// taktickej (veľa braní/šachov = málo orezávania) pozícii mohla bežať
// neobmedzene dlho na pomalšom počítači.
function minimax(chess, depth, alpha, beta, maximizing, deadline) {
  if (depth === 0 || chess.game_over() || Date.now() > deadline) {
    return evaluateBoard(chess)
  }

  const moves = orderMoves(chess.moves({ verbose: true }))

  if (maximizing) {
    let best = -Infinity
    for (const m of moves) {
      chess.move(m)
      best = Math.max(best, minimax(chess, depth - 1, alpha, beta, false, deadline))
      chess.undo()
      alpha = Math.max(alpha, best)
      if (beta <= alpha || Date.now() > deadline) break
    }
    return best
  }

  let best = Infinity
  for (const m of moves) {
    chess.move(m)
    best = Math.min(best, minimax(chess, depth - 1, alpha, beta, true, deadline))
    chess.undo()
    beta = Math.min(beta, best)
    if (beta <= alpha || Date.now() > deadline) break
  }
  return best
}

function searchAtDepth(chess, depth, maximizing, deadline) {
  const moves = orderMoves(chess.moves({ verbose: true }))
  const scored = []
  for (const m of moves) {
    if (Date.now() > deadline) return null // stihli sme len časť — táto hĺbka sa nepoužije
    chess.move(m)
    const score = minimax(chess, Math.max(depth - 1, 0), -Infinity, Infinity, !maximizing, deadline)
    chess.undo()
    scored.push({ move: m, score })
  }
  return scored
}

// Postupné prehlbovanie (depth 1, 2, 3...) s časovým limitom namiesto
// pevnej hĺbky. Rýchlosť toho istého výpočtu sa môže naprieč rôznymi
// počítačmi (aj Web Workermi na tom istom stroji) prekvapivo líšiť, takže
// pevná hĺbka = nepredvídateľný, niekedy aj desiatky sekúnd dlhý výpočet.
// S časovým limitom appka vždy vráti najlepší ťah, aký stihla nájsť do
// daného času — na pomalšom stroji jednoducho z menšej hĺbky.
function findBestMove(chess, maxDepth, timeLimitMs) {
  const startMoves = orderMoves(chess.moves({ verbose: true }))
  if (startMoves.length === 0) return null
  if (startMoves.length === 1) return startMoves[0]

  const maximizing = chess.turn() === 'w'
  const deadline = Date.now() + timeLimitMs
  let bestMove = startMoves[0]

  for (let depth = 1; depth <= maxDepth; depth++) {
    const scored = searchAtDepth(chess, depth, maximizing, deadline)
    if (!scored) break // čas vypršal uprostred tejto hĺbky, ostáva výsledok z predošlej

    scored.sort((a, b) => maximizing ? b.score - a.score : a.score - b.score)
    const bestScore = scored[0].score
    const epsilon = 20 // ~0.2 pešiaka tolerancia pre "rovnako dobré" ťahy
    const topMoves = scored.filter(s => Math.abs(s.score - bestScore) <= epsilon)
    bestMove = topMoves[Math.floor(Math.random() * topMoves.length)].move

    if (Date.now() > deadline) break
  }

  return bestMove
}

const DIFFICULTY_TIME_LIMITS = { 1: 1000, 2: 1800, 3: 3000 }

self.onmessage = function (e) {
  const { fen, depth, requestId } = e.data
  const chess = new Chess(fen)
  const timeLimitMs = DIFFICULTY_TIME_LIMITS[depth] || 1500
  const move = findBestMove(chess, depth, timeLimitMs)
  self.postMessage({ move, requestId })
}
