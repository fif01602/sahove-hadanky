import { game, board, initBoard } from './game-instance.js'
import { state, saveAll } from './state.js'
import { DIFFICULTIES } from './puzzle-filters.js'
import { soundCorrect, soundWrong, soundSolved } from './audio.js'
import { launchConfetti } from './confetti.js'
import { checkAchievements, renderAchievements } from './achievements.js'
import { updateQuestProgress, updateQuestStreak } from './quests.js'
import { updatePlayerRating, drawRatingGraph } from './rating.js'
import { addToHistory } from './history.js'
import { updateFavoriteButton } from './favorites.js'
import { updateBonusPoints, updateBestStreak, updateTotalSolved, getTimeBonus, showStats } from './stats-ui.js'
import { loadRushPuzzle, updateRushDisplay, endPuzzleRush } from './puzzle-rush.js'
import { loadDailyPuzzle } from './daily-challenge.js'
import { awardPuzzleCoins } from './coins.js'
import { takeHint, hintsLeft, freeHintToday } from './hints.js'
import { rollGolden, comboBreak, playBonus } from './play-bonus.js'
import { raceSolved } from './live-race.js'
import { newsSolved } from './news.js'
import { calmNow } from './calm-mode.js'
import { rollPuzzleDrop } from './album.js'
import { classTrack } from './class-challenge.js'
import { valEarn } from './valentin.js'
import { petSolve, petMistake } from './pet.js'
import { liveQuestSolve } from './live-quests.js'
import { recordSolveTime } from './day-stats.js'
import { recordStreakSolve } from './day-streak.js'
import { bossWrongMove, bossSolved } from './boss.js'
import { handleMastersMove, mastersCanMove } from './masters.js'
import { recordThemeAttempt, loadTrainingPuzzle, updateTrainingInfo } from './training.js'
import { handleAiPlayerMove, isPlayerMoveAllowed } from './vs-computer.js'
import { clearBoardSelection, handleDrop, handleDragStart, handleSnapEnd } from './board-input.js'

let timerInterval = null
let autoNextTimeout = null
const AUTO_NEXT_DELAY = 3000

// Po vyriešení puzzle v normálnom/tréningovom režime automaticky naskočí
// ďalšie puzzle o 3s. Kontroluje pri spustení, že medzičasom nedošlo
// k zmene (iný mód, iné puzzle, reset), aby neskočil na nesprávne miesto.
function scheduleAutoNext(solvedFen) {
  clearTimeout(autoNextTimeout)
  autoNextTimeout = setTimeout(() => {
    autoNextTimeout = null
    if (state.dailyChallengeMode || state.puzzleRushMode) return
    if (!state.puzzleSolved) return
    if (!state.currentPuzzle || state.currentPuzzle.fen !== solvedFen) return
    nextPuzzle()
  }, AUTO_NEXT_DELAY)
}

// Výkony pre achievementy (Blesk, Nad svoje sily, Vrchol). Volať pred
// updatePlayerRating(), aby sa porovnávalo s ratingom pred týmto puzzle.
// Po nápovede alebo zobrazení riešenia sa nerátajú.
function recordSolveFeats() {
  if (state.hintTaken || state.solutionShown) return
  const puzzleRating = parseInt(state.currentPuzzle.rating) || 0
  if (state.timer <= 5) state.solvedUnder5s = true
  if (puzzleRating >= state.playerRating + 400) state.solvedAbove400 = true
  state.hardestSolvedRating = Math.max(state.hardestSolvedRating, puzzleRating)
}

export function resetStats() {
  if (!confirm('Resetovať skóre, streak a bonusy? Rating a vyriešené puzzle zostanú.')) return
  state.score = 0
  state.streak = 0
  state.bestStreak = 0
  state.bonusPoints = 0
  state.totalTime = 0
  state.puzzleHistory = []
  saveAll()
  updateScore()
  updateStreak()
  updateBestStreak()
  updateBonusPoints()
  updateTotalSolved()
  document.getElementById('status').innerHTML = '🔄 Štatistiky resetované!'
}

export function applyFilter() {
  const diff = DIFFICULTIES[state.currentDifficulty]
  state.remainingPuzzles = state.allPuzzles.filter(p => {
    const r = parseInt(p.rating)
    const matchDiff = r >= diff.min && r <= diff.max
    const matchTheme = state.currentThemeFilter === 'all' || (p.theme && p.theme.includes(state.currentThemeFilter))
    return matchDiff && matchTheme && !state.solvedPuzzleIds.includes(p.fen)
  })
  state.remainingPuzzles.sort(() => Math.random() - 0.5)
  updatePuzzleNumber()
}

export function startTimer() {
  clearInterval(timerInterval)
  state.timer = 0
  updateTimer()
  timerInterval = setInterval(() => {
    state.timer++
    updateTimer()
  }, 1000)
}

export function stopTimer() { clearInterval(timerInterval) }

export function updateTimer() {
  document.getElementById('timer').innerHTML = '⏱ Čas: ' + state.timer + 's'
}

export function updateScore() {
  document.getElementById('score').innerHTML = '✅ Správne: ' + state.score
}

export function updateStreak() {
  document.getElementById('streak').innerHTML = '🔥 Streak: ' + state.streak
}

export function updatePuzzleNumber() {
  document.getElementById('puzzleNumber').innerHTML = '📚 Zostáva: ' + state.remainingPuzzles.length
}

export function updateTurn() {
  const dot = document.getElementById('turnIndicator')
  if (!dot) return
  const white = game.turn() === 'w'
  dot.classList.toggle('black', !white)
  dot.title = 'Na ťahu: ' + (white ? 'Biely' : 'Čierny')
}

export function flipBoard() {
  board.orientation('flip')
}

export function removeHighlights() {
  const squares = document.querySelectorAll('#board .square-55d63')
  squares.forEach(square => { square.style.background = '' })
  // Volá sa na začiatku každého načítania puzzle/pozície — zároveň je to
  // najspoľahlivejšie miesto na zrušenie prípadného rozkliknutého výberu
  // figúrky (bodiek) z predošlého puzzle, bez nutnosti upravovať každé
  // jedno miesto, čo nové puzzle načítava.
  clearBoardSelection()
}

export function highlightMove(from, to) {
  removeHighlights()
  const fromSquare = document.querySelector('#board .square-' + from)
  const toSquare = document.querySelector('#board .square-' + to)
  if (fromSquare) fromSquare.style.background = '#f7ec74'
  if (toSquare) toSquare.style.background = '#f7ec74'
}

export function updateRating() {
  document.getElementById('rating').innerHTML = '⭐ Rating puzzle: ' + state.currentPuzzle.rating
  const themeEl = document.getElementById('theme')
  if (themeEl) {
    themeEl.innerHTML = ''
    themeEl.style.display = 'none'
  }
}

export function showTheme() {
  const themeEl = document.getElementById('theme')
  if (!themeEl || !state.currentPuzzle.theme) return
  const themes = state.currentPuzzle.theme
    .split(' ')
    .map(t => '<span class="theme-tag">' + t + '</span>')
    .join(' ')
  themeEl.innerHTML = '🏷 ' + themes
  themeEl.style.display = 'block'
}

// 💡 Nápoveda: ukáže figúrku, ktorou treba ťahať. 1 za deň je zadarmo,
// ďalšie sa berú zo zásoby 💡 (balíčky v obchode, odmeny) — viď hints.js.
function updateHintButton() {
  const btn = document.getElementById('hintBtn')
  if (!btn) return
  const word = document.body.classList.contains('kid-mode') ? '💡 Pomoc' : '💡 Nápoveda' // 🧒 detský režim
  const t = freeHintToday() ? `${word} (zadarmo)` : `${word} (${hintsLeft()})`
  if (btn.textContent !== t) btn.textContent = t
}
setInterval(updateHintButton, 1000)
window.addEventListener('hintschange', updateHintButton)

export function showHint() {
  if (state.puzzleRushMode || state.blunderMode || state.aiMode || state.dailyChallengeMode || state.bossMode || state.mastersMode) return
  if (!state.currentPuzzle || state.puzzleSolved) return
  const took = takeHint()
  if (!took) {
    document.getElementById('status').innerHTML = '💡 Nemáš nápovedy. Kúp si balíček v 🛒 obchode (karta 💡 Nápovedy) — zajtra máš zase 1 zadarmo.'
    return
  }
  state.hintUsedThisPuzzle = true
  state.hintTaken = true
  const expectedMove = state.currentPuzzle.moves[state.currentMoveIndex]
  const from = expectedMove.substring(0, 2)
  const fromSquare = document.querySelector('#board .square-' + from)
  if (fromSquare) fromSquare.style.background = '#74c0f7'
  setTimeout(() => { removeHighlights() }, 1500)
  document.getElementById('status').innerHTML = took === 'free'
    ? `💡 Dnešná nápoveda zadarmo. Ďalšie zo zásoby: ${hintsLeft()} 💡`
    : `💡 Nápoveda zo zásoby — ostáva ${hintsLeft()} 💡`
  state.streak = 0
  updateStreak()
  updateHintButton()
  saveAll()
}

export function showSolution() {
  if (state.puzzleRushMode || state.blunderMode || state.aiMode || state.dailyChallengeMode || state.bossMode || state.mastersMode) return
  stopTimer()
  state.solutionShown = true
  state.streak = 0
  updateStreak()

  document.getElementById('solutionBtn').style.display = 'none'
  document.getElementById('refreshBtn').style.display = 'none'
  document.getElementById('status').innerHTML = '👁 Riešenie...'

  const remainingMoves = state.currentPuzzle.moves.slice(state.currentMoveIndex)
  let delay = 0

  remainingMoves.forEach((move, i) => {
    setTimeout(() => {
      const from = move.substring(0, 2)
      const to = move.substring(2, 4)
      game.move({ from, to, promotion: 'q' })
      board.position(game.fen(), true)
      highlightMove(from, to)
      soundCorrect()
      if (i === remainingMoves.length - 1) {
        document.getElementById('status').innerHTML = '👁 Riešenie zobrazené'
        showTheme()
        addToHistory(false)
      }
    }, delay)
    delay += 800
  })

  saveAll()
}

export function loadRandomPuzzle() {
  state.puzzleSolved = false

  if (state.remainingPuzzles.length === 0) {
    stopTimer()
    showStats()
    return
  }

  const index = Math.floor(Math.random() * state.remainingPuzzles.length)
  state.currentPuzzle = state.remainingPuzzles[index]
  state.remainingPuzzles.splice(index, 1)
  state.currentMoveIndex = 0
  state.hintUsedThisPuzzle = false
  state.hintTaken = false
  state.mistakeTaken = false
  state.solutionShown = false

  game.load(state.currentPuzzle.fen)
  board.orientation(game.turn() === 'w' ? 'white' : 'black')
  board.position(game.fen(), true)
  removeHighlights()

  document.getElementById('status').innerHTML = ''
  document.getElementById('refreshBtn').style.display = 'none'
  document.getElementById('solutionBtn').style.display = 'none'
  document.getElementById('stats').style.display = 'none'

  updatePuzzleNumber()
  updateTurn()
  updateRating()
  updateFavoriteButton()
  startTimer()
  rollGolden() // ✨ šanca na zlatú úlohu
}

export function onDrop(source, target) {
  if (state.aiMode) return handleAiPlayerMove(source, target)
  if (state.mastersMode) return handleMastersMove(source, target)

  const move = game.move({
    from: source,
    to: target,
    promotion: 'q'
  })

  if (move === null) return 'snapback'

  const playedMove = source + target + (move.promotion ? move.promotion : '')
  const expectedMove = state.currentPuzzle.moves[state.currentMoveIndex]

  // ZLÝ ŤAH
  if (playedMove !== expectedMove) {
    soundWrong()
    game.undo()
    board.position(game.fen(), true)

    if (state.puzzleRushMode) {
      recordThemeAttempt(state.currentPuzzle.theme, false)
      state.rushLives--
      updateRushDisplay()
      document.getElementById('status').innerHTML = '❌ Nesprávny ťah!'
      if (state.rushLives <= 0) {
        setTimeout(() => endPuzzleRush(), 800)
      } else {
        setTimeout(() => {
          game.load(state.currentPuzzle.fen)
          board.orientation(game.turn() === 'w' ? 'white' : 'black')
          board.position(game.fen(), true)
          removeHighlights()
          state.currentMoveIndex = 0
          document.getElementById('status').innerHTML = ''
          updateTurn()
        }, 800)
      }
      return
    }

    recordThemeAttempt(state.currentPuzzle.theme, false)
    state.mistakeTaken = true
    petMistake() // 🐾 maznáčik povzbudí
    comboBreak('mistake') // 🔥 combo končí (ak nemáš 🛡️ štít)
    if (state.bossMode) {
      bossWrongMove() // puzzle týždňa: zlý ťah = stratený pokus, rating sa nemení
      return
    }
    if (state.dailyChallengeMode) {
      state.dailyMistakes++
      state.dailyPuzzleMistake = true
    }
    state.streak = 0
    updateStreak()
    if (!calmNow()) updatePlayerRating(false) // 😌 v pokojnom režime sa rating nemení
    addToHistory(false)
    document.getElementById('status').innerHTML = '❌ Nesprávny ťah'
    document.getElementById('refreshBtn').style.display = 'inline-block'
    // V dennej výzve sa riešenie zobraziť nedá.
    if (!state.dailyChallengeMode) document.getElementById('solutionBtn').style.display = 'inline-block'
    saveAll()
    return
  }

  // SPRÁVNY ŤAH
  soundCorrect()
  highlightMove(source, target)
  state.currentMoveIndex++

  if (!state.puzzleRushMode) {
    document.getElementById('refreshBtn').style.display = 'inline-block'
    document.getElementById('solutionBtn').style.display = 'none'
  }

  // PUZZLE HOTOVÉ
  if (state.currentMoveIndex >= state.currentPuzzle.moves.length) {

    if (state.puzzleRushMode) {
      recordThemeAttempt(state.currentPuzzle.theme, true)
      state.rushScore++
      const rushCoins = awardPuzzleCoins()
      classTrack('solve', { theme: state.currentPuzzle.theme, clean: true }) // 🏫 triedne výzvy
      classTrack('rush')
      valEarn(1) // 💘 Valentín
      petSolve() // 🐾 maznáčik
      liveQuestSolve({ rush: true, clean: true, theme: state.currentPuzzle.theme, rating: state.currentPuzzle.rating }) // 🎯 živé questy
      recordStreakSolve()
      if (state.rushVariant !== 'survival') updateQuestProgress('rush_solve')
      soundSolved()
      updateRushDisplay()
      document.getElementById('status').innerHTML = '✅ +1 (' + state.rushScore + ') 🪙 +' + rushCoins
      setTimeout(() => {
        document.getElementById('status').innerHTML = ''
        loadRushPuzzle()
      }, 600)
      return
    }

    stopTimer()
    state.puzzleSolved = true
    showTheme()
    launchConfetti(2000)
    recordThemeAttempt(state.currentPuzzle.theme, true)

    const solveHour = new Date().getHours()
    if (solveHour >= 0 && solveHour < 4) state.solvedAtNight = true
    if (solveHour >= 5 && solveHour < 7) state.solvedAtDawn = true

    if (state.bossMode) {
      bossSolved()
      saveAll()
      return
    }

    if (!state.dailyChallengeMode) {
      state.score++
      state.streak++

      if (state.streak > state.bestStreak) {
        state.bestStreak = state.streak
        updateBestStreak()
      }

      state.totalTime += state.timer

      // Mince len za prvé vyriešenie (nedajú sa farmiť cez Refresh/históriu)
      // a len bez chyby, nápovedy či zobrazeného riešenia.
      let coinsEarned = 0
      if (!state.solvedPuzzleIds.includes(state.currentPuzzle.fen)) {
        state.solvedPuzzleIds.push(state.currentPuzzle.fen)
        updateTotalSolved()
        petSolve() // 🐾 maznáčik
        liveQuestSolve({ clean: !state.hintTaken && !state.solutionShown && !state.mistakeTaken, theme: state.currentPuzzle.theme, rating: state.currentPuzzle.rating, seconds: state.timer })
        classTrack('solve', { theme: state.currentPuzzle.theme, clean: !state.hintTaken && !state.solutionShown && !state.mistakeTaken })
        if (!state.hintTaken && !state.solutionShown && !state.mistakeTaken) {
          coinsEarned = awardPuzzleCoins()
          rollPuzzleDrop() // 🃏 šanca na kartu do albumu
          valEarn(1) // 💘 Valentín
        }
      }
      if (!state.hintTaken && !state.solutionShown && !state.mistakeTaken) recordSolveTime(state.timer)
      const pb = playBonus(!state.hintTaken && !state.solutionShown && !state.mistakeTaken, coinsEarned) // ✨ zlatá úloha + 🔥 combo
      coinsEarned += pb.extra
      raceSolved() // 🏁 živé preteky
      newsSolved() // 🗞️ úloha z novín

      recordSolveFeats()
      recordStreakSolve()
      addToHistory(true)
      soundSolved()
      updateScore()
      updateStreak()
      if (!state.solutionShown && !calmNow()) updatePlayerRating(true, state.hintTaken ? 0.5 : 1)
      updateQuestProgress('solve')
      if (!state.hintUsedThisPuzzle) {
        updateQuestProgress('solve_no_hint')
        state.noHintSolvesTotal++
      }
      if (state.timer <= 15) updateQuestProgress('solve_fast')
      if (state.currentPuzzle.theme && state.currentPuzzle.theme.includes('mate')) updateQuestProgress('solve_theme_mate')
      updateQuestStreak(state.streak)

      const bonus = calmNow() ? 0 : getTimeBonus() // 😌 bez bodov za rýchlosť
      state.bonusPoints += bonus
      state.bonusEarnedTotal += bonus
      updateBonusPoints()

      let bonusText = ''
      if (bonus === 3) bonusText = ' ⚡ Neuveriteľne rýchlo! +3 body'
      else if (bonus === 2) bonusText = ' ⚡ Rýchlo! +2 body'
      else if (bonus === 1) bonusText = ' ⚡ +1 bod'

      const coinsText = coinsEarned > 0 ? ' 🪙 +' + coinsEarned + (coinsEarned === 1 ? ' minca' : ' mince')
        : state.mistakeTaken ? ' · po chybe bez mincí' : ''

      document.getElementById('status').innerHTML =
        (calmNow() ? '✅ Správne vyriešené! 😌' : '✅ Správne vyriešené za ' + state.timer + ' sekúnd!') + bonusText + coinsText + pb.text + ' <em>(ďalšia úloha o 3s...)</em>'

      if (document.getElementById('ratingGraph').style.display === 'block') {
        drawRatingGraph()
      }
      if (document.getElementById('achievementsPanel').style.display === 'block') {
        renderAchievements()
      }

      if (state.trainingMode) {
        state.trainingSolved++
        state.trainingTotalSolved++
        updateTrainingInfo()
      }

      checkAchievements()
      scheduleAutoNext(state.currentPuzzle.fen)

    } else {
      state.dailyScore++
      state.dailyResults[state.dailyIndex] = state.dailyPuzzleMistake ? '🟨' : '🟩'
      const dailyCoins = state.dailyPuzzleMistake ? 0 : awardPuzzleCoins() // po chybe bez mincí
      classTrack('solve', { theme: state.currentPuzzle.theme, clean: !state.dailyPuzzleMistake })
      if (!state.dailyPuzzleMistake) valEarn(1) // 💘 Valentín
      petSolve() // 🐾 maznáčik
      liveQuestSolve({ clean: !state.dailyPuzzleMistake, theme: state.currentPuzzle.theme, rating: state.currentPuzzle.rating })
      recordSolveFeats()
      recordStreakSolve()
      updateQuestProgress('solve')
      showTheme()
      soundSolved()
      updatePlayerRating(true)
      document.getElementById('status').innerHTML =
        '✅ Správne! (' + state.dailyScore + '/' + state.dailyPuzzles.length + ')' + (dailyCoins ? ' 🪙 +' + dailyCoins : ' · po chybe bez mincí')

      setTimeout(() => {
        state.dailyIndex++
        loadDailyPuzzle()
      }, 1200)
    }

    saveAll()
    return
  }

  // AUTOMATICKÝ ŤAH SÚPERA
  const opponentMove = state.currentPuzzle.moves[state.currentMoveIndex]
  setTimeout(() => {
    game.move({
      from: opponentMove.substring(0, 2),
      to: opponentMove.substring(2, 4),
      promotion: 'q'
    })
    board.position(game.fen(), true)
    highlightMove(opponentMove.substring(0, 2), opponentMove.substring(2, 4))
    state.currentMoveIndex++
    updateTurn()
  }, 600)
}

export function resetPuzzle() {
  if (state.puzzleRushMode || state.blunderMode || state.aiMode) return
  clearTimeout(autoNextTimeout)
  game.load(state.currentPuzzle.fen)
  board.orientation(game.turn() === 'w' ? 'white' : 'black')
  board.position(game.fen(), true)
  state.hintUsedThisPuzzle = false
  state.currentMoveIndex = 0
  state.puzzleSolved = false
  document.getElementById('status').innerHTML = ''
  document.getElementById('refreshBtn').style.display = 'none'
  document.getElementById('solutionBtn').style.display = 'none'
  removeHighlights()
  updateTurn()
  startTimer()
}

export function nextPuzzle() {
  if (state.puzzleRushMode || state.blunderMode || state.aiMode || state.bossMode || state.mastersMode) return
  clearTimeout(autoNextTimeout)
  if (state.dailyChallengeMode) {
    state.dailyIndex++
    loadDailyPuzzle()
    return
  }
  if (!state.puzzleSolved) {
    state.streak = 0
    comboBreak() // 🔥 preskočená úloha zruší combo
    updateStreak()
    saveAll()
  }
  state.puzzleSolved = false
  if (state.trainingMode) {
    loadTrainingPuzzle()
    return
  }
  loadRandomPuzzle()
}

export function onDragStart() {
  // V móde Detektív blunderov sa ťahy len prehrávajú/posudzujú, nedajú sa ťahať.
  if (state.blunderMode) return false
  if (state.aiMode) return isPlayerMoveAllowed()
  if (state.mastersMode) return mastersCanMove()
  return true
}

export function setupBoard() {
  initBoard(handleDrop, handleDragStart, handleSnapEnd)
}
