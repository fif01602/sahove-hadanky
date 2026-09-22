// Centrálny zdieľaný stav aplikácie. Iné moduly čítajú aj menia vlastnosti
// objektu `state` priamo (napr. `state.score++`), namiesto lokálnych
// premenných v každom module — vyhýba sa to obmedzeniu ES modulov,
// že importovaný `let` sa nedá znovu priradiť z iného súboru.

export const state = {
  // puzzle session
  allPuzzles: [],
  remainingPuzzles: [],
  currentPuzzle: null,
  currentMoveIndex: 0,
  puzzleSolved: false,
  timer: 0,
  hintUsedThisPuzzle: false,

  // filtre
  currentDifficulty: localStorage.getItem('difficulty') || 'all',
  currentThemeFilter: localStorage.getItem('themeFilter') || 'all',

  // denná výzva
  dailyChallengeMode: false,
  dailyPuzzles: [],
  dailyIndex: 0,
  dailyScore: 0,
  lastDailyDate: localStorage.getItem('lastDailyDate') || '',
  dailyCompleted: localStorage.getItem('dailyCompleted') === 'true',
  dailyStreak: parseInt(localStorage.getItem('dailyStreak')) || 0,
  lastDailyStreakDate: localStorage.getItem('lastDailyStreakDate') || '',

  // puzzle rush
  puzzleRushMode: false,
  rushScore: 0,
  rushLives: 3,
  rushTimeLeft: 180,
  rushBestScore: parseInt(localStorage.getItem('rushBestScore')) || 0,

  // tréning na slabé miesta
  trainingMode: false,
  trainingSolved: 0,
  trainingThemes: [],
  // úspešnosť podľa témy: { [téma]: { attempts, solved } }
  themeStats: JSON.parse(localStorage.getItem('themeStats')) || {},

  // detektív blunderov
  blunderMode: false,
  blunderRoundActive: false,
  blunderIsActuallyBlunder: false,
  blunderCorrect: 0,
  blunderTotal: 0,
  blunderStreak: 0,
  blunderBestStreak: parseInt(localStorage.getItem('blunderBestStreak')) || 0,

  // hráč vs počítač
  aiMode: false,
  aiThinking: false,
  aiPlayerColor: localStorage.getItem('aiPlayerColor') || 'w',
  aiDifficulty: parseInt(localStorage.getItem('aiDifficulty')) || 2,
  aiWins: parseInt(localStorage.getItem('aiWins')) || 0,
  aiLosses: parseInt(localStorage.getItem('aiLosses')) || 0,
  aiDraws: parseInt(localStorage.getItem('aiDraws')) || 0,

  // skóre a rating
  playerRating: parseInt(localStorage.getItem('playerRating')) || 1000,
  score: parseInt(localStorage.getItem('score')) || 0,
  streak: parseInt(localStorage.getItem('streak')) || 0,
  bonusPoints: parseInt(localStorage.getItem('bonusPoints')) || 0,
  bestStreak: parseInt(localStorage.getItem('bestStreak')) || 0,
  totalTime: parseInt(localStorage.getItem('totalTime')) || 0,
  solvedPuzzleIds: JSON.parse(localStorage.getItem('solvedPuzzleIds')) || [],
  ratingHistory: JSON.parse(localStorage.getItem('ratingHistory')) || [1000],
  puzzleHistory: JSON.parse(localStorage.getItem('puzzleHistory')) || [],

  // obľúbené
  favoritePuzzles: JSON.parse(localStorage.getItem('favoritePuzzles')) || [],

  // achievementy
  unlockedAchievements: JSON.parse(localStorage.getItem('unlockedAchievements')) || [],
  noHintSolvesTotal: parseInt(localStorage.getItem('noHintSolvesTotal')) || 0,
  trainingTotalSolved: parseInt(localStorage.getItem('trainingTotalSolved')) || 0,
  perfectDailyCount: parseInt(localStorage.getItem('perfectDailyCount')) || 0,
  flawlessRushCount: parseInt(localStorage.getItem('flawlessRushCount')) || 0,
  solvedAtNight: localStorage.getItem('solvedAtNight') === 'true',
  solvedAtDawn: localStorage.getItem('solvedAtDawn') === 'true',

  // questy
  dailyQuestDate: localStorage.getItem('dailyQuestDate') || '',
  dailyQuests: JSON.parse(localStorage.getItem('dailyQuests')) || [],
  weeklyQuestWeekStart: localStorage.getItem('weeklyQuestWeekStart') || '',
  weeklyQuests: JSON.parse(localStorage.getItem('weeklyQuests')) || [],
}

export function saveAll() {
  localStorage.setItem('playerRating', state.playerRating)
  localStorage.setItem('score', state.score)
  localStorage.setItem('streak', state.streak)
  localStorage.setItem('bonusPoints', state.bonusPoints)
  localStorage.setItem('bestStreak', state.bestStreak)
  localStorage.setItem('totalTime', state.totalTime)
  localStorage.setItem('solvedPuzzleIds', JSON.stringify(state.solvedPuzzleIds))
  localStorage.setItem('lastDailyDate', state.lastDailyDate)
  localStorage.setItem('dailyCompleted', state.dailyCompleted)
  localStorage.setItem('ratingHistory', JSON.stringify(state.ratingHistory))
  localStorage.setItem('unlockedAchievements', JSON.stringify(state.unlockedAchievements))
  localStorage.setItem('noHintSolvesTotal', state.noHintSolvesTotal)
  localStorage.setItem('trainingTotalSolved', state.trainingTotalSolved)
  localStorage.setItem('perfectDailyCount', state.perfectDailyCount)
  localStorage.setItem('flawlessRushCount', state.flawlessRushCount)
  localStorage.setItem('solvedAtNight', state.solvedAtNight)
  localStorage.setItem('solvedAtDawn', state.solvedAtDawn)
  localStorage.setItem('aiPlayerColor', state.aiPlayerColor)
  localStorage.setItem('aiDifficulty', state.aiDifficulty)
  localStorage.setItem('aiWins', state.aiWins)
  localStorage.setItem('aiLosses', state.aiLosses)
  localStorage.setItem('aiDraws', state.aiDraws)
  localStorage.setItem('dailyStreak', state.dailyStreak)
  localStorage.setItem('lastDailyStreakDate', state.lastDailyStreakDate)
  localStorage.setItem('puzzleHistory', JSON.stringify(state.puzzleHistory))
  localStorage.setItem('favoritePuzzles', JSON.stringify(state.favoritePuzzles))
  localStorage.setItem('themeStats', JSON.stringify(state.themeStats))
  localStorage.setItem('difficulty', state.currentDifficulty)
  localStorage.setItem('rushBestScore', state.rushBestScore)
  localStorage.setItem('blunderBestStreak', state.blunderBestStreak)
  localStorage.setItem('themeFilter', state.currentThemeFilter)
  localStorage.setItem('dailyQuestDate', state.dailyQuestDate)
  localStorage.setItem('dailyQuests', JSON.stringify(state.dailyQuests))
  localStorage.setItem('weeklyQuestWeekStart', state.weeklyQuestWeekStart)
  localStorage.setItem('weeklyQuests', JSON.stringify(state.weeklyQuests))
}

export function resetAll() {
  localStorage.clear()
  location.reload()
}
