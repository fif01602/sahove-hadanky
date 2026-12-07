import { state, saveAll } from './state.js'
import { game, board } from './game-instance.js'
import { removeHighlights, highlightMove, updateTurn, applyFilter, loadRandomPuzzle } from './puzzle.js'
import { checkAchievements } from './achievements.js'
import { getCoinReward, addCoins } from './coins.js'

let autoNextTimeout = null
let roundPuzzleRating = 0

// Vyberie náhodný legálny ťah z aktuálnej pozície INÝ ako ten správny.
// V taktickej puzzle pozícii je "iný" ťah takmer vždy reálny blunder,
// keďže tieto pozície sú z definície vyhrotené a majú jediné správne riešenie.
function pickAlternativeMove(correctUci) {
  const moves = game.moves({ verbose: true })
  const candidates = moves.filter(m => (m.from + m.to + (m.promotion || '')) !== correctUci)
  if (candidates.length === 0) return null
  return candidates[Math.floor(Math.random() * candidates.length)]
}

export function startBlunderMode() {
  if (state.dailyChallengeMode || state.puzzleRushMode || state.trainingMode || state.aiMode || state.bossMode || state.mastersMode) return

  state.blunderMode = true
  state.blunderCorrect = 0
  state.blunderTotal = 0
  state.blunderStreak = 0

  document.getElementById('blunderInfo').style.display = 'block'
  document.getElementById('normalActions').style.display = 'none'
  document.getElementById('dailyBtn').style.display = 'none'
  document.getElementById('rushBtn').style.display = 'none'
  document.getElementById('survivalBtn').style.display = 'none'
  document.getElementById('trainingBtn').style.display = 'none'
  document.getElementById('blunderBtn').style.display = 'none'

  document.getElementById('stats').style.display = 'none'
  document.getElementById('ratingGraph').style.display = 'none'
  document.getElementById('achievementsPanel').style.display = 'none'
  document.getElementById('historyPanel').style.display = 'none'
  document.getElementById('favoritesPanel').style.display = 'none'

  loadBlunderRound()
}

export function loadBlunderRound() {
  clearTimeout(autoNextTimeout)
  state.blunderRoundActive = false

  if (state.allPuzzles.length === 0) return

  const p = state.allPuzzles[Math.floor(Math.random() * state.allPuzzles.length)]
  roundPuzzleRating = p.rating
  game.load(p.fen)
  board.orientation(game.turn() === 'w' ? 'white' : 'black')
  board.position(game.fen(), true)
  removeHighlights()

  const correctUci = p.moves[0]
  const showBlunder = Math.random() < 0.5
  const alt = showBlunder ? pickAlternativeMove(correctUci) : null

  let from, to, promotion
  if (alt) {
    from = alt.from
    to = alt.to
    promotion = alt.promotion || 'q'
    state.blunderIsActuallyBlunder = true
  } else {
    from = correctUci.substring(0, 2)
    to = correctUci.substring(2, 4)
    promotion = correctUci.substring(4) || 'q'
    state.blunderIsActuallyBlunder = false
  }

  game.move({ from, to, promotion })
  board.position(game.fen(), true)
  highlightMove(from, to)
  updateTurn()

  document.getElementById('status').innerHTML = ''
  updateBlunderLabel()
  state.blunderRoundActive = true
}

export function guessGood() { answerBlunder(false) }
export function guessBlunder() { answerBlunder(true) }

function answerBlunder(guessIsBlunder) {
  if (!state.blunderRoundActive) return
  state.blunderRoundActive = false

  const correct = guessIsBlunder === state.blunderIsActuallyBlunder
  state.blunderTotal++

  // Za správnu odpoveď mince podľa ratingu puzzle, rovnako ako v normálnom režime.
  let coinsEarned = 0
  if (correct) {
    coinsEarned = getCoinReward(roundPuzzleRating)
    addCoins(coinsEarned)
    state.blunderCorrect++
    state.blunderStreak++
    if (state.blunderStreak > state.blunderBestStreak) {
      state.blunderBestStreak = state.blunderStreak
    }
  } else {
    state.blunderStreak = 0
  }

  saveAll()
  checkAchievements()
  updateBlunderLabel()

  const reveal = state.blunderIsActuallyBlunder ? '🚫 Bol to blunder!' : '✅ Bol to dobrý ťah.'
  document.getElementById('status').innerHTML = (correct ? '✅ Správne! 🪙 +' + coinsEarned + ' ' : '❌ Nesprávne. ') + reveal + ' <em>(ďalšie kolo o 2s...)</em>'

  autoNextTimeout = setTimeout(loadBlunderRound, 2000)
}

function updateBlunderLabel() {
  const el = document.getElementById('blunderLabel')
  if (!el) return
  el.innerHTML = '🕵 Skóre: ' + state.blunderCorrect + ' / ' + state.blunderTotal + ' · Séria: ' + state.blunderStreak
}

export function exitBlunderMode() {
  clearTimeout(autoNextTimeout)
  state.blunderMode = false
  state.blunderRoundActive = false

  document.getElementById('blunderInfo').style.display = 'none'
  document.getElementById('normalActions').style.display = 'flex'
  document.getElementById('dailyBtn').style.display = 'inline-block'
  document.getElementById('rushBtn').style.display = 'inline-block'
  document.getElementById('survivalBtn').style.display = 'inline-block'
  document.getElementById('trainingBtn').style.display = 'inline-block'
  document.getElementById('blunderBtn').style.display = 'inline-block'

  saveAll()
  applyFilter()
  loadRandomPuzzle()
}
