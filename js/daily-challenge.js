import { state, saveAll } from './state.js'
import { game, board } from './game-instance.js'
import { getTodaySeed, getTodayString, getYesterdayString, seededRandom } from './utils.js'
import { removeHighlights, updateTurn, updateRating, startTimer, stopTimer, applyFilter, loadRandomPuzzle } from './puzzle.js'
import { launchConfetti } from './confetti.js'
import { updateQuestProgress } from './quests.js'
import { addDiamonds } from './coins.js'
import { hasSharableDaily } from './share.js'
import { passDailyChallenge } from './masters-event.js'
import { checkAchievements } from './achievements.js'
import { updateFavoriteButton } from './favorites.js'
import { giveCard } from './album.js'
import { classTrack } from './class-challenge.js'
import { valEarn } from './valentin.js'

const DAY_RANGES = {
  1: { min: 0,    max: 500,  label: 'Pondelok - Ľahká' },
  2: { min: 250,  max: 750,  label: 'Utorok - Mierna' },
  3: { min: 500,  max: 1000, label: 'Streda - Stredná' },
  4: { min: 750,  max: 1250, label: 'Štvrtok - Pokročilá' },
  5: { min: 1000, max: 1500, label: 'Piatok - Ťažká' },
  6: { min: 1250, max: 1750, label: 'Sobota - Veľmi ťažká' },
  0: { min: 1500, max: 2000, label: 'Nedeľa - Expertná' },
}

export function startDailyChallenge() {
  if (state.bossMode || state.mastersMode) return
  const today = getTodayString()
  const dayOfWeek = new Date().getDay()
  const range = DAY_RANGES[dayOfWeek]

  if (state.dailyCompleted && state.lastDailyDate === today) {
    document.getElementById('status').innerHTML =
      '✅ Dennú výzvu si už dnes splnil! Príď zajtra.'
    return
  }

  state.dailyChallengeMode = true
  // „splnené“ zo včera treba zrušiť — inak by po obnovení stránky uprostred výzvy
  // appka považovala dnešnú výzvu za splnenú (lastDailyDate je už dnešný)
  state.dailyCompleted = false
  state.dailyIndex = 0
  state.dailyScore = 0
  state.dailyMistakes = 0
  state.dailyResults = []
  state.lastDailyDate = today

  const seed = getTodaySeed()
  const rng = seededRandom(seed)

  const filtered = state.allPuzzles.filter(p => {
    const r = parseInt(p.rating)
    return r >= range.min && r <= range.max
  })

  const shuffled = [...filtered].sort(() => rng() - 0.5)
  state.dailyPuzzles = shuffled.slice(0, 5)

  if (state.dailyPuzzles.length === 0) {
    document.getElementById('status').innerHTML = '⚠️ Žiadne puzzle pre dnešnú výzvu!'
    state.dailyChallengeMode = false
    return
  }

  document.getElementById('dailyBtn').style.display = 'none'
  document.getElementById('rushBtn').style.display = 'none'
  document.getElementById('survivalBtn').style.display = 'none'
  // V dennej výzve nie je nápoveda ani zobrazenie riešenia.
  document.getElementById('hintBtn').style.display = 'none'
  document.getElementById('dailyInfo').style.display = 'block'
  document.getElementById('dailyLabel').innerHTML = '📅 Denná výzva: ' + range.label
  document.getElementById('dailyProgress').innerHTML = 'Puzzle 1 / ' + state.dailyPuzzles.length

  document.getElementById('stats').style.display = 'none'
  document.getElementById('ratingGraph').style.display = 'none'
  document.getElementById('achievementsPanel').style.display = 'none'
  document.getElementById('historyPanel').style.display = 'none'
  loadDailyPuzzle()
  saveAll()
}

export function loadDailyPuzzle() {
  if (state.dailyIndex >= state.dailyPuzzles.length) {
    endDailyChallenge()
    return
  }

  state.currentPuzzle = state.dailyPuzzles[state.dailyIndex]
  state.currentMoveIndex = 0
  state.hintUsedThisPuzzle = false
  state.hintTaken = false
  state.mistakeTaken = false
  state.dailyPuzzleMistake = false
  state.solutionShown = false
  state.puzzleSolved = false

  game.load(state.currentPuzzle.fen)
  board.orientation(game.turn() === 'w' ? 'white' : 'black')
  board.position(game.fen(), true)
  removeHighlights()

  document.getElementById('status').innerHTML = ''
  document.getElementById('refreshBtn').style.display = 'none'
  document.getElementById('solutionBtn').style.display = 'none'
  document.getElementById('dailyProgress').innerHTML =
    'Puzzle ' + (state.dailyIndex + 1) + ' / ' + state.dailyPuzzles.length
  updateTurn()
  updateRating()
  updateFavoriteButton()
  startTimer()
}

export function endDailyChallenge() {
  stopTimer()
  state.dailyChallengeMode = false
  state.dailyCompleted = true
  state.lastDailyDate = getTodayString()

  // Bezchybná = všetky puzzle vyriešené a ani jeden zlý ťah (Refresh po chybe nepomôže).
  const perfect = state.dailyScore === state.dailyPuzzles.length && state.dailyMistakes === 0
  if (perfect) {
    state.perfectDailyCount++
    addDiamonds(1)
  }
  giveCard('📅 Za dennú výzvu') // 🃏 karta do albumu
  classTrack('daily') // 🏫 triedne výzvy
  valEarn(3) // 💘 Valentín

  // Výsledok na zdieľanie — preskočené puzzle nemajú záznam, tie sú 🟥
  const total = state.dailyPuzzles.length
  state.lastDailyShare = {
    date: getTodayString(),
    grid: Array.from({ length: total }, (_, i) => state.dailyResults[i] || '🟥').join(''),
    score: state.dailyScore,
    total,
    perfect,
  }

  updateDailyStreak()
  passDailyChallenge(perfect)
  updateQuestProgress('daily_completed')
  saveAll()
  launchConfetti(5000)

  document.getElementById('dailyInfo').style.display = 'none'
  document.getElementById('dailyBtn').style.display = 'inline-block'
  document.getElementById('rushBtn').style.display = 'inline-block'
  document.getElementById('survivalBtn').style.display = 'inline-block'
  document.getElementById('hintBtn').style.display = ''
  setDailyButtonShareMode()

  const statsEl = document.getElementById('stats')
  statsEl.style.display = 'block'
  statsEl.innerHTML = `
    <h2>📅 Denná výzva dokončená!</h2>
    <div class="stats-grid">
      <div class="stat-item">
        <span class="stat-label">✅ Vyriešené</span>
        <span class="stat-value">${state.dailyScore} / ${state.dailyPuzzles.length}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">🏆 Tvoj rating</span>
        <span class="stat-value">${state.playerRating}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">📅 Denný streak</span>
        <span class="stat-value">${state.dailyStreak} dní</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">❌ Chyby</span>
        <span class="stat-value">${state.dailyMistakes}</span>
      </div>
    </div>
    <p style="margin-top:14px; font-weight:bold;">
      ${perfect ? '💎 Bezchybná výzva! Bonus +1 💎' : '💎 Bez jedinej chyby by si dostal bonusový diamant.'}
    </p>
    <div class="share-grid">${state.lastDailyShare.grid}</div>
    <div class="btn-row" style="margin-top:12px;">
      <button class="share-btn" data-action="shareDaily">📋 Zdieľať výsledok</button>
      <button data-action="exitDailyChallenge">🎮 Späť na normálnu hru</button>
    </div>
  `
}

// Po splnení výzvy sa tlačidlo dennej výzvy zmení na „zdieľaj výsledok“.
export function setDailyButtonShareMode() {
  const btn = document.getElementById('dailyBtn')
  if (!hasSharableDaily()) {
    // splnené ešte pred zavedením zdieľania — nie je čo zdieľať
    btn.textContent = '✅ Výzva splnená!'
    btn.disabled = true
    return
  }
  btn.innerHTML = '✅ Výzva splnená · 📋 Zdieľať'
  btn.disabled = false
  btn.dataset.action = 'shareDaily'
}

// Späť na normálnu hru — po dokončení výzvy aj uprostred nej (tlačidlo 🚪 v #dailyInfo)
export function exitDailyChallenge() {
  stopTimer()
  state.dailyChallengeMode = false
  document.getElementById('dailyBtn').style.display = 'inline-block'
  document.getElementById('rushBtn').style.display = 'inline-block'
  document.getElementById('survivalBtn').style.display = 'inline-block'
  document.getElementById('hintBtn').style.display = ''
  document.getElementById('stats').style.display = 'none'
  document.getElementById('dailyInfo').style.display = 'none'
  applyFilter()
  loadRandomPuzzle()
}

export function updateDailyStreak() {
  const today = getTodayString()
  if (state.lastDailyStreakDate === today) return

  const yesterdayStr = getYesterdayString()

  if (state.lastDailyStreakDate === yesterdayStr) {
    state.dailyStreak++
  } else {
    state.dailyStreak = 1
  }

  state.lastDailyStreakDate = today
  saveAll()
  checkAchievements()
  updateDailyStreakDisplay()
}

export function updateDailyStreakDisplay() {
  const el = document.getElementById('dailyStreakInfo')
  if (el) el.innerHTML = '📅 Denný: ' + state.dailyStreak + ' dní'
}
