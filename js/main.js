import { state, resetAll, saveAll } from './state.js'
import { getTodayString } from './utils.js'
import { board } from './game-instance.js'
import { setupBoard, resetPuzzle, resetStats, showHint, showSolution, nextPuzzle, flipBoard, applyFilter, loadRandomPuzzle, updateScore, updateStreak, updateTurn, updatePuzzleNumber } from './puzzle.js'
import { setDifficulty, setThemeFilter, initDifficultyButtons, initThemeButtons } from './puzzle-filters.js'
import { cycleTheme, initTheme } from './theme.js'
import { cycleBoardTheme, initBoardTheme } from './board-theme.js'
import { toggleGraph } from './rating.js'
import { toggleAchievements, checkAchievements } from './achievements.js'
import { toggleQuests, initQuests } from './quests.js'
import { toggleHistory, replayPuzzle } from './history.js'
import { toggleFavorite, toggleFavoritesPanel, playFavorite, removeFavorite } from './favorites.js'
import { startDailyChallenge, exitDailyChallenge, setDailyButtonShareMode } from './daily-challenge.js'
import { shareDailyResult } from './share.js'
import { initSettings, toggleSound, toggleAnimations, toggleTips, toggleCoords } from './settings.js'
import { initEndgames, openEndgames, closeEndgames } from './endgame.js'
import { initAcademy, openAcademy, closeAcademy } from './academy.js'
import { initCoordTrainer, openCoordTrainer, closeCoordTrainer } from './coord-trainer.js'
import { initTipOfDay } from './tips.js'
import { initWeeklySummary } from './day-stats.js'
import { startBoss, exitBoss, updateBossButton } from './boss.js'
import { initLoginRewards, claimLoginReward } from './login-rewards.js'
import { initMasters, openMastersPicker, closeMastersPicker } from './masters.js'
import { initMastersEvent, openMastersEvent, closeMastersEvent } from './masters-event.js'
import { startPuzzleRush, exitPuzzleRush, startSurvival } from './puzzle-rush.js'
import { startTraining, exitTraining } from './training.js'
import { startBlunderMode, exitBlunderMode, guessGood, guessBlunder } from './blunder-detective.js'
import { startAiMode, exitAiMode, newAiGame, setAiColor, setAiDifficulty, setRivalMode, selectRival } from './vs-computer.js'
import { updateBonusPoints, updateBestStreak, updateTotalSolved, updateProgressBar } from './stats-ui.js'
import { updateCoinsDisplay, updateDiamondsDisplay } from './coins.js'
import { displayPlayerRating } from './rating.js'
import { updateDailyStreakDisplay } from './daily-challenge.js'
import { initBoardInput } from './board-input.js'
import { initDayStreak, toggleStreakPanel } from './day-streak.js'
import { initTrader, toggleTrader } from './trader.js'
import { initShop, openShop, closeShop } from './shop.js'
import { initProfile, openProfile, closeProfile } from './profile.js'
import { initEvent, openEvent, closeEvent } from './event.js'
import { initValentin, openValentin, closeValentin } from './valentin.js'
import { initFasiangy, openFasiangy, closeFasiangy } from './fasiangy.js'
import { initTimers } from './live-timers.js'
import { initPlayBonus } from './play-bonus.js'
import { initGuest } from './guest.js'
import { initArrows } from './board-arrows.js'
import { initReport, openReport, closeReport } from './report.js'
import { initThemeDay, playThemeDay } from './theme-day.js'
import { initRace, playRace } from './live-race.js'
import { initRatingMilestones, closeRatingMilestone } from './rating-milestones.js'
import { initNews, openNews, closeNews } from './news.js'
import { initProfiles, openProfiles, closeProfiles } from './profiles.js'
import { initKidMode, toggleKidMode } from './kid-mode.js'
import { initBannerDeck } from './banner-deck.js'
import { initCalm, toggleCalm } from './calm-mode.js'
import { initYearChallenge, openYearChallenge, closeYearChallenge } from './year-challenge.js'
import { initDailyKit, openDailyKit, closeDailyKit } from './daily-kit.js'
import { initStreakRescue } from './streak-rescue.js'
import { initGamesMenu } from './games-menu.js'
import { initCutscene } from './cutscene.js'
import { initAdmin, openAdmin, closeAdmin } from './admin.js'
import { initHappyHour } from './happy-hour.js'
import { initCoinBoost } from './coin-boost.js'
import { initYearRecap, openYearRecap } from './year-recap.js'
import { initWheel, openWheel, closeWheel } from './wheel.js'
import { initInvite, openInvite, closeInvite } from './invite.js'
import { initInstall, openInstall, closeInstall } from './install.js'
import { initSeason, openSeason, closeSeason } from './season.js'
import { initSilvester } from './silvester.js'
import { initResolution, openResolution, closeResolution } from './resolution.js'
import { initTrack, closeTrack } from './daily-track.js'
import { initPet, openPet, closePet } from './pet.js'
import { initBackup, openBackup, closeBackup } from './backup.js'
import { openCalendar, closeCalendar } from './event-calendar.js'
import { initDuel, openDuel, closeDuel, checkDuelLink } from './duel.js'
import { initTourney, openTourney, closeTourney, checkTourneyLink } from './tourney.js'
import { initAlbum, openAlbum, closeAlbum } from './album.js'
import { initTeacher, openTeacher, closeTeacher, checkTeacherLink } from './teacher.js'
import { initClass, openClass, closeClass, checkClassLink } from './class-challenge.js'
import { initSecrets } from './secrets.js'
import { startTour, maybeStartTour } from './tour.js'

// Oba bočné panely (Menu vľavo, Hry vpravo) fungujú rovnako — jeden
// všeobecný toggler pre obidva, aby sa logika neduplikovala.
const SIDEBARS = [
  { action: 'toggleMenu', panel: 'menuPanel', backdrop: 'menuBackdrop' },
  { action: 'toggleGamesMenu', panel: 'gamesMenuPanel', backdrop: 'gamesMenuBackdrop' },
]

function closeAllSidebars() {
  SIDEBARS.forEach(s => {
    document.getElementById(s.panel).style.display = 'none'
    document.getElementById(s.backdrop).style.display = 'none'
  })
}

function makeSidebarToggle(panelId, backdropId) {
  return () => {
    const el = document.getElementById(panelId)
    const open = el.style.display === 'none' || el.style.display === ''
    // Nech nie sú otvorené oba naraz — na užšej obrazovke by sa prekrývali.
    closeAllSidebars()
    if (open) {
      el.style.display = 'block'
      document.getElementById(backdropId).style.display = 'block'
    }
  }
}

const toggleMenu = makeSidebarToggle('menuPanel', 'menuBackdrop')
const toggleGamesMenu = makeSidebarToggle('gamesMenuPanel', 'gamesMenuBackdrop')

// AKCIE OVLÁDANÉ TLAČIDLAMI (data-action / data-arg v HTML)
// Namiesto onclick="..." atribútov v HTML je tu jeden delegovaný listener,
// ktorý funguje rovnako pre statické aj dynamicky generované tlačidlá
// (napr. tlačidlá vo výsledkovej obrazovke).
const actions = {
  toggleMenu,
  toggleGamesMenu,
  shareDaily: el => shareDailyResult(el),
  toggleSound,
  toggleAnimations,
  toggleTips,
  toggleCoords,
  openEndgames,
  openCalendar,
  openDuel,
  startTour,
  closeDuel,
  openTourney,
  closeTourney,
  openAlbum: el => openAlbum(el.dataset.arg),
  closeAlbum,
  openTeacher,
  closeTeacher,
  openClass,
  closeClass,
  closeCalendar,
  closeEndgames,
  openAcademy,
  closeAcademy,
  openCoordTrainer,
  closeCoordTrainer,
  startBoss,
  exitBoss,
  claimLoginReward,
  openMastersPicker,
  closeMastersPicker,
  openMastersEvent,
  closeMastersEvent,
  toggleStreakPanel,
  toggleTrader,
  openShop: el => openShop(el.dataset.tab),
  closeShop,
  openProfile,
  closeProfile,
  openEvent,
  closeEvent,
  openValentin,
  closeValentin,
  openFasiangy,
  openReport,
  playThemeDay,
  playRace,
  closeRatingMilestone,
  openNews,
  openProfiles,
  toggleKidMode,
  toggleCalm,
  openYearChallenge,
  closeYearChallenge,
  openDailyKit,
  closeDailyKit,
  closeProfiles,
  closeNews,
  closeReport,
  closeFasiangy,
  openAdmin,
  closeAdmin,
  openYearRecap,
  openWheel,
  openInvite,
  openInstall,
  openSeason,
  openResolution,
  closeResolution,
  closeTrack,
  closeSeason,
  closeInstall,
  closeInvite,
  closeWheel,
  openPet,
  closePet,
  openBackup,
  closeBackup,
  cycleTheme,
  cycleBoardTheme,
  startDailyChallenge,
  exitDailyChallenge,
  startPuzzleRush: () => startPuzzleRush(),
  exitPuzzleRush,
  startSurvival,
  startTraining,
  exitTraining,
  startBlunderMode,
  exitBlunderMode,
  guessGood,
  guessBlunder,
  startAiMode,
  exitAiMode,
  newAiGame,
  resetStats,
  resetPuzzle,
  showSolution,
  showHint,
  flipBoard,
  toggleGraph,
  toggleAchievements,
  toggleQuests,
  toggleHistory,
  toggleFavorite,
  toggleFavoritesPanel,
  nextPuzzle,
  resetAll,
  setDifficulty: el => setDifficulty(el.dataset.diff),
  setThemeFilter: el => setThemeFilter(el.dataset.theme),
  aiSetColor: el => setAiColor(el.dataset.color),
  aiSetDifficulty: el => setAiDifficulty(parseInt(el.dataset.depth, 10)),
  rivalMode: el => setRivalMode(el.dataset.on === '1'),
  rivalSelect: el => selectRival(el.dataset.id),
  replayPuzzle: el => replayPuzzle(parseInt(el.dataset.arg, 10)),
  playFavorite: el => playFavorite(parseInt(el.dataset.arg, 10)),
  removeFavorite: el => removeFavorite(parseInt(el.dataset.arg, 10)),
}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]')
  if (!el) return
  const handler = actions[el.dataset.action]
  if (handler) handler(el)

  // Klik na položku VNÚTRI bočného panela (nie na jeho vlastné tlačidlo)
  // panel zatvorí, aby neprekážal nad tým, čo práve otvoril.
  for (const s of SIDEBARS) {
    // data-keep-open = prepínače (napr. zvuk), po ktorých má panel ostať otvorený
    if (el.dataset.action !== s.action && !('keepOpen' in el.dataset) && el.closest('#' + s.panel)) {
      document.getElementById(s.panel).style.display = 'none'
      document.getElementById(s.backdrop).style.display = 'none'
    }
  }
})

// KLÁVESOVÉ SKRATKY: medzerník = ďalšia úloha, H = nápoveda.
// Ak má fokus tlačidlo/input, necháme prehliadač spracovať kláves normálne
// (napr. medzerník by inak klikol na fokusnuté tlačidlo AJ spustil skratku).
document.addEventListener('keydown', e => {
  if (e.target.closest('button, input, textarea, select')) return

  if (e.code === 'Space') {
    e.preventDefault()
    nextPuzzle()
  } else if (e.key.toLowerCase() === 'h') {
    showHint()
  }
})

// TÉMA (svetlá/tmavá/nočná) sa nastavuje hneď, nezávisle od načítania puzzlov
initTheme()
initBoardTheme()
initSettings()

function resizeBoard() {
  const wrapper = document.getElementById('board-wrapper')
  const size = Math.min(wrapper.offsetWidth, 500)
  document.getElementById('board').style.width = size + 'px'
  if (board) board.resize()
}

window.addEventListener('resize', resizeBoard)
// Šachovnica sa prepočíta aj vtedy, keď sa zmení miesto pre ňu bez zmeny okna
// (detský režim, posuvník, bannery…) — inak by ostala širšia a okraj by sa odrezal.
let lastBoardW = 0
if (window.ResizeObserver) {
  new ResizeObserver(() => {
    const w = document.getElementById('board-wrapper').offsetWidth
    if (w !== lastBoardW) { lastBoardW = w; requestAnimationFrame(resizeBoard) }
  }).observe(document.getElementById('board-wrapper'))
}
window.addEventListener('load', () => setTimeout(resizeBoard, 300))

setupBoard()
initBoardInput()

// TESTOVACIE NASTAVENIA cez adresu — fungujú len lokálne (SPUSTIT.bat), nie na webe:
//   http://localhost:53219/?preview=1&gifts=100
//   preview=1 → ukáže Ohňostroj pred vydaním (preview=0 ho zase skryje)
//   gifts=N   → nastaví počet darčekových mincí 🎁
if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
  const params = new URLSearchParams(location.search)
  if (params.get('preview') === '1') localStorage.setItem('fireworkPreview', '1')
  if (params.get('preview') === '0') localStorage.removeItem('fireworkPreview')
  if (params.has('gifts')) {
    state.giftCoins = Math.max(0, parseInt(params.get('gifts'), 10) || 0)
    saveAll()
  }
}

// Peňaženka, séria dní, výmenník a profil/obchod nepotrebujú puzzle —
// zobrazia sa hneď, nie až po načítaní veľkého puzzles.json.
updateCoinsDisplay()
updateDiamondsDisplay()
initDayStreak()
initTrader()
initShop()
initProfile()
updateBossButton()
initLoginRewards()
initMasters()
initMastersEvent()
initEvent()
initValentin()
initFasiangy()
initTimers()
initPlayBonus()
initGuest()
initArrows()
initReport()
initThemeDay()
initRace()
initRatingMilestones()
initNews()
initProfiles()
initKidMode()
initCalm()
initYearChallenge()
initDailyKit()
initStreakRescue()
initGamesMenu()
initCutscene()
initBannerDeck()
initAdmin()
initHappyHour()
initCoinBoost()
initYearRecap()
initWheel()
initInvite()
initInstall()
initSeason()
initSilvester()
initResolution()
initTrack()
initPet()
initBackup()
initTipOfDay()
initEndgames()
initAcademy(openEndgames)
initDuel()
initAlbum()
initTeacher()
initClass()
initTourney()
initSecrets()
initCoordTrainer()
initWeeklySummary()

fetch('puzzles.json')
  .then(response => response.json())
  .then(data => {
    state.allPuzzles = data
    checkDuelLink()
    checkTourneyLink()
    checkTeacherLink()
    checkClassLink()

    const today = getTodayString()
    if (state.dailyCompleted && state.lastDailyDate === today) {
      setDailyButtonShareMode()
    }

    initDifficultyButtons()
    initThemeButtons()
    applyFilter()
    loadRandomPuzzle()
    maybeStartTour()
    updateScore()
    updateStreak()
    updateTurn()
    updatePuzzleNumber()
    updateBonusPoints()
    updateBestStreak()
    updateTotalSolved()
    updateProgressBar()
    displayPlayerRating()
    updateDailyStreakDisplay()
    checkAchievements()
    initQuests()
  })
