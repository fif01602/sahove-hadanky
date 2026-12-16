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
  // Platia pre celé puzzle a Refresh ich nezruší (vynulujú sa až pri ďalšom puzzle):
  // nápoveda → bez mincí a polovičný zisk ratingu; riešenie → bez mincí a bez ratingu
  hintTaken: false,
  mistakeTaken: false, // zlý ťah v aktuálnom puzzle → za vyriešenie už nie sú mince (prežije Refresh)
  solutionShown: false,

  // filtre
  currentDifficulty: localStorage.getItem('difficulty') || 'all',
  currentThemeFilter: localStorage.getItem('themeFilter') || 'all',

  // denná výzva
  dailyChallengeMode: false,
  dailyPuzzles: [],
  dailyIndex: 0,
  dailyScore: 0,
  // zlé ťahy v aktuálnej dennej výzve (0 = bezchybná → bonusový diamant)
  dailyMistakes: 0,

  // puzzle týždňa (boss) — viď boss.js
  bossMode: false,

  // Exploring Masters — viď masters.js
  mastersMode: false,
  mastersProgress: JSON.parse(localStorage.getItem('mastersProgress')) || {}, // { idPartie: { completed, stars } }
  masteryClaimed: JSON.parse(localStorage.getItem('masteryClaimed')) || [],    // id majstrov, za ktorých už je 🎓 mastery bod
  masteryRewardsClaimed: parseInt(localStorage.getItem('masteryRewardsClaimed')) || 0, // pripísané úrovne mastery passu
  mastersGamesCompleted: parseInt(localStorage.getItem('mastersGamesCompleted')) || 0,

  // event Majstri šachu (pass) — viď masters-event.js
  passStars: parseInt(localStorage.getItem('passStars')) || 0,               // všetky ⭐ získané počas eventu
  passStarsTraded: parseInt(localStorage.getItem('passStarsTraded')) || 0,   // ⭐ vymenené za 🏆 (len nad 400)
  passPremium: localStorage.getItem('passPremium') === 'true',
  passFreeClaimed: parseInt(localStorage.getItem('passFreeClaimed')) || 0,   // posledná pripísaná úroveň (bezplatná)
  passPremiumClaimed: parseInt(localStorage.getItem('passPremiumClaimed')) || 0,
  trophies: parseInt(localStorage.getItem('trophies')) || 0,
  eventDailyDate: localStorage.getItem('eventDailyDate') || '',
  eventDailyTasks: JSON.parse(localStorage.getItem('eventDailyTasks')) || [], // denné eventové úlohy
  eventTasksWeek: localStorage.getItem('eventTasksWeek') || '',
  eventTasks: JSON.parse(localStorage.getItem('eventTasks')) || [],         // [{ id, progress, done }]
  passDailyCreditDate: localStorage.getItem('passDailyCreditDate') || '',   // dátum, za ktorý už denná výzva dala ⭐
  bossWeek: localStorage.getItem('bossWeek') || '',
  bossAttemptsLeft: localStorage.getItem('bossAttemptsLeft') === null ? 3 : parseInt(localStorage.getItem('bossAttemptsLeft')),
  bossSolvedWeek: localStorage.getItem('bossSolvedWeek') || '',
  bossSolvedTotal: parseInt(localStorage.getItem('bossSolvedTotal')) || 0,
  dailyResults: [],          // výsledok každého puzzle vo výzve: '🟩' / '🟨' (chýbajúce = 🟥)
  dailyPuzzleMistake: false, // bola chyba v aktuálnom puzzle výzvy?
  lastDailyShare: JSON.parse(localStorage.getItem('lastDailyShare')) || null, // { date, grid, score, total, perfect }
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
  rushVariant: 'rush', // 'rush' | 'survival' (režim Prežitie používa logiku Rushu)
  survivalBestScore: parseInt(localStorage.getItem('survivalBestScore')) || 0,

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
  // výhry podľa obtiažnosti { 1, 2, 3 } a výhry za čiernych (rátajú sa od zavedenia)
  aiWinsByDifficulty: JSON.parse(localStorage.getItem('aiWinsByDifficulty')) || { 1: 0, 2: 0, 3: 0 },
  aiWinsAsBlack: parseInt(localStorage.getItem('aiWinsAsBlack')) || 0,
  // Súperi (rivals.js): režim súperov, vybraný súper, počet výhier nad každým
  aiRivalMode: localStorage.getItem('aiRivalMode') !== '0',
  aiRival: localStorage.getItem('aiRival') || null,
  rivalsBeaten: JSON.parse(localStorage.getItem('rivalsBeaten')) || {},
  // Blitz duel (duel.js)
  duelsPlayed: parseInt(localStorage.getItem('duelsPlayed')) || 0,
  duelWins: parseInt(localStorage.getItem('duelWins')) || 0,
  duelPerfect: parseInt(localStorage.getItem('duelPerfect')) || 0,
  // 🎟️ uplatnené promo kódy (promo.js) — ukladajú sa len hashe
  redeemedCodes: JSON.parse(localStorage.getItem('redeemedCodes')) || [],
  // 👋 návod pre nových hráčov (tour.js) už videl
  tourDone: localStorage.getItem('tourDone') === '1',
  // 🏆 Týždenný turnaj (tourney.js)
  tourney: JSON.parse(localStorage.getItem('tourney')) || null, // tento týždeň: { week, start, results[], done, score, solved, secs }
  tourneyFriends: JSON.parse(localStorage.getItem('tourneyFriends')) || { week: '', list: [] },
  tourneyHistory: JSON.parse(localStorage.getItem('tourneyHistory')) || [],
  tourneyBuddies: JSON.parse(localStorage.getItem('tourneyBuddies')) || [], // mená kamarátov — pamätajú sa natrvalo
  tourneysPlayed: parseInt(localStorage.getItem('tourneysPlayed')) || 0,
  tourneyBest: parseInt(localStorage.getItem('tourneyBest')) || 0,
  tourneyPerfect: parseInt(localStorage.getItem('tourneyPerfect')) || 0,
  // 🃏 Album kariet (album.js)
  albumCards: JSON.parse(localStorage.getItem('albumCards')) || {}, // id → počet kusov
  albumSetsDone: JSON.parse(localStorage.getItem('albumSetsDone')) || [],
  albumComplete: localStorage.getItem('albumComplete') === '1',
  albumPacksOpened: parseInt(localStorage.getItem('albumPacksOpened')) || 0,
  // 👩‍🏫 Režim učiteľa (teacher.js)
  teacherSets: JSON.parse(localStorage.getItem('teacherSets')) || [], // sady učiteľa aj s výsledkami žiakov
  teacherDone: JSON.parse(localStorage.getItem('teacherDone')) || [], // id sád, ktoré som ako žiak dokončil (odmena len raz)
  studentResults: JSON.parse(localStorage.getItem('studentResults')) || [], // moje kódy pre učiteľa (📨)
  // 🏫 Triedne výzvy (class-challenge.js)
  classJoined: JSON.parse(localStorage.getItem('classJoined')) || [],         // výzvy, do ktorých som prihlásený ako žiak
  classChallenges: JSON.parse(localStorage.getItem('classChallenges')) || [], // výzvy, ktoré som vytvoril ako učiteľ
  // 💘 Valentínsky mini event: srdiečka 💝, lístky na minihru, štatistiky
  val: Object.assign({ hearts: 0, earned: 0, day: '', today: 0, tickets: 3, refillAt: 0, games: 0, perfect: 0 }, JSON.parse(localStorage.getItem('val')) || {}),

  // skóre a rating
  playerRating: parseInt(localStorage.getItem('playerRating')) || 1000,
  score: parseInt(localStorage.getItem('score')) || 0,
  streak: parseInt(localStorage.getItem('streak')) || 0,
  bonusPoints: parseInt(localStorage.getItem('bonusPoints')) || 0,
  // celkovo zarobené ⚡ (pre achievementy) — výmena za mince ani reset štatistík ich nezníži
  bonusEarnedTotal: parseInt(localStorage.getItem('bonusEarnedTotal')) || parseInt(localStorage.getItem('bonusPoints')) || 0,
  coins: parseInt(localStorage.getItem('coins')) || 0,
  diamonds: parseInt(localStorage.getItem('diamonds')) || 0,
  // Celkovo zarobené (pre achievementy) — neklesne, keď sa mince minú v obchode.
  // Pri prvom spustení sa doplní aktuálnym zostatkom.
  coinsEarnedTotal: parseInt(localStorage.getItem('coinsEarnedTotal')) || parseInt(localStorage.getItem('coins')) || 0,
  diamondsEarnedTotal: parseInt(localStorage.getItem('diamondsEarnedTotal')) || parseInt(localStorage.getItem('diamonds')) || 0,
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
  solvedUnder5s: localStorage.getItem('solvedUnder5s') === 'true',
  solvedAbove400: localStorage.getItem('solvedAbove400') === 'true',
  hardestSolvedRating: parseInt(localStorage.getItem('hardestSolvedRating')) || 0,
  questsCompletedTotal: parseInt(localStorage.getItem('questsCompletedTotal')) || 0,
  hardQuestsCompletedTotal: parseInt(localStorage.getItem('hardQuestsCompletedTotal')) || 0,
  // „Perfektný deň“ = splnené všetky denné questy; séria dní po sebe
  perfectDayStreak: parseInt(localStorage.getItem('perfectDayStreak')) || 0,
  bestPerfectDayStreak: parseInt(localStorage.getItem('bestPerfectDayStreak')) || 0,
  lastPerfectDayDate: localStorage.getItem('lastPerfectDayDate') || '',

  // séria dní (aspoň 1 puzzle denne bez nápovedy/riešenia) — viď day-streak.js
  dayStreak: parseInt(localStorage.getItem('dayStreak')) || 0,
  bestDayStreak: parseInt(localStorage.getItem('bestDayStreak')) || 0,
  lastStreakDay: localStorage.getItem('lastStreakDay') || '',
  lostDayStreak: parseInt(localStorage.getItem('lostDayStreak')) || 0,
  streakDayHistory: JSON.parse(localStorage.getItem('streakDayHistory')) || [],
  streakFreezers: parseInt(localStorage.getItem('streakFreezers')) || 0,
  streakFrozenDays: JSON.parse(localStorage.getItem('streakFrozenDays')) || [],

  // profil a obchod (kozmetika) — viď shop.js
  profileName: localStorage.getItem('profileName') || 'Hráč',
  ownedItems: JSON.parse(localStorage.getItem('ownedItems')) || [],
  equippedIcon: localStorage.getItem('equippedIcon') || 'icon_default',
  equippedFrame: localStorage.getItem('equippedFrame') || 'frame_none',
  equippedNameStyle: localStorage.getItem('equippedNameStyle') || 'name_default',
  equippedTitle: localStorage.getItem('equippedTitle') || '', // id achievementu s titulom, '' = bez titulu
  equippedPieces: localStorage.getItem('equippedPieces') || 'pieces_classic',
  equippedSound: localStorage.getItem('equippedSound') || 'sound_classic',
  dayStats: JSON.parse(localStorage.getItem('dayStats')) || {},              // { 'YYYY-MM-DD': { s: puzzle, c: mince, r: rating } }
  recordDaySolved: parseInt(localStorage.getItem('recordDaySolved')) || 0,   // najviac puzzle za jeden deň
  recordDayPopupDate: localStorage.getItem('recordDayPopupDate') || '',
  fastestSolve: parseInt(localStorage.getItem('fastestSolve')) || 0,         // s, 0 = zatiaľ žiadne
  weeklySummaryWeek: localStorage.getItem('weeklySummaryWeek') || '',       // týždeň, v ktorom sa už ukázal súhrn
  tipClosedDate: localStorage.getItem('tipClosedDate') || '',
  equippedEffect: localStorage.getItem('equippedEffect') || 'effect_confetti',
  // tréning koncoviek, súradníc a mesačná výzva — viď endgame.js, coord-trainer.js, monthly.js
  endgameStars: JSON.parse(localStorage.getItem('endgameStars')) || {},     // { idKoncovky: 1–3 }
  academyStars: JSON.parse(localStorage.getItem('academyStars')) || {},     // 🎓 akadémia { idLekcie: 1–3 } — viď academy.js
  academyExams: JSON.parse(localStorage.getItem('academyExams')) || {},     // 🎓 splnené skúšky { idKapitoly: true }
  academyReview: JSON.parse(localStorage.getItem('academyReview')) || {},   // 🔁 opakovačka { fen: { p, step, due } }
  coordBest: parseInt(localStorage.getItem('coordBest')) || 0,
  quizBest: parseInt(localStorage.getItem('quizBest')) || 0,              // kvíz „Kto to zahral?“ (z 10)
  monthKey: localStorage.getItem('monthKey') || '',                        // 'YYYY-MM'
  monthSolved: parseInt(localStorage.getItem('monthSolved')) || 0,
  monthClaimed: parseInt(localStorage.getItem('monthClaimed')) || 0,       // koľko stupňov odmien už je pripísaných

  // denná odmena za prihlásenie — viď login-rewards.js
  loginDay: parseInt(localStorage.getItem('loginDay')) || 0,      // ktorý deň kolotoča (0–6) je na rade
  loginLastClaim: localStorage.getItem('loginLastClaim') || '',

  // limitovaný event (minihra s jazdcom) — viď event.js
  eventTickets: localStorage.getItem('eventTickets') === null ? 5 : parseInt(localStorage.getItem('eventTickets')),
  eventTicketRefillAt: parseInt(localStorage.getItem('eventTicketRefillAt')) || 0, // kedy začalo dopĺňanie (ms), 0 = plno
  giftCoins: parseInt(localStorage.getItem('giftCoins')) || 0,
  eventGamesPlayed: parseInt(localStorage.getItem('eventGamesPlayed')) || 0,
  eventPerfectGames: parseInt(localStorage.getItem('eventPerfectGames')) || 0, // hry so všetkými 5 darčekmi
  giftCoinsEarnedTotal: parseInt(localStorage.getItem('giftCoinsEarnedTotal')) || parseInt(localStorage.getItem('giftCoins')) || 0,
  adventOpened: JSON.parse(localStorage.getItem('adventOpened')) || [], // otvorené okienka (čísla dní)
  xmasTrade: JSON.parse(localStorage.getItem('xmasTrade')) || { day: '', sold: 0 }, // ⇄ vianočný výmenník: predané 🎁 dnes
  coinBoostUntil: parseInt(localStorage.getItem('coinBoostUntil')) || 0, // ⚡ 2× mince do (ms)
  // 🐾 Šachový maznáčik (pet.js)
  pet: Object.assign({ type: '', name: '', xp: 0, food: 80, joy: 80, last: 0, owned: [], wear: {}, hidden: false, gameDay: '', games: 0, best: 0 }, JSON.parse(localStorage.getItem('pet')) || {}),
  // 🎡 Koleso šťastia (wheel.js)
  wheel: Object.assign({ day: '', freeUsed: false, paid: 0, hhUsed: [], spins: 0, jackpots: 0 }, JSON.parse(localStorage.getItem('wheel')) || {}),
  // 📊 Šachový rok 2026 (year-recap.js)
  yearRecapSeen: localStorage.getItem('yearRecapSeen') === '1',
  yearRecapClaimed: localStorage.getItem('yearRecapClaimed') === '1',
  // vianočný stromček — viď xmas-tree.js
  treeOwned: JSON.parse(localStorage.getItem('treeOwned')) || {},     // { idOzdoby: kúpených kusov }
  treeSlots: JSON.parse(localStorage.getItem('treeSlots')) || {},     // { idMiesta: idOzdoby }
  treeToggles: JSON.parse(localStorage.getItem('treeToggles')) || {}, // { idEfektu: zapnutý? }
  // ohňostroj — viď firework.js
  fwOwned: JSON.parse(localStorage.getItem('fwOwned')) || {},     // { idRakety/doplnku: kúpených kusov }
  fwSlots: JSON.parse(localStorage.getItem('fwSlots')) || {},     // { idOdpaliska: idRakety }
  fwToggles: JSON.parse(localStorage.getItem('fwToggles')) || {}, // { idDoplnku: zapnutý? }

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
  localStorage.setItem('bonusEarnedTotal', state.bonusEarnedTotal)
  localStorage.setItem('coins', state.coins)
  localStorage.setItem('diamonds', state.diamonds)
  localStorage.setItem('coinsEarnedTotal', state.coinsEarnedTotal)
  localStorage.setItem('diamondsEarnedTotal', state.diamondsEarnedTotal)
  localStorage.setItem('aiWinsByDifficulty', JSON.stringify(state.aiWinsByDifficulty))
  localStorage.setItem('aiWinsAsBlack', state.aiWinsAsBlack)
  localStorage.setItem('aiRivalMode', state.aiRivalMode ? '1' : '0')
  if (state.aiRival) localStorage.setItem('aiRival', state.aiRival)
  localStorage.setItem('rivalsBeaten', JSON.stringify(state.rivalsBeaten))
  localStorage.setItem('duelsPlayed', state.duelsPlayed)
  localStorage.setItem('duelWins', state.duelWins)
  localStorage.setItem('duelPerfect', state.duelPerfect)
  localStorage.setItem('redeemedCodes', JSON.stringify(state.redeemedCodes))
  localStorage.setItem('tourDone', state.tourDone ? '1' : '0')
  localStorage.setItem('tourney', JSON.stringify(state.tourney))
  localStorage.setItem('tourneyFriends', JSON.stringify(state.tourneyFriends))
  localStorage.setItem('tourneyHistory', JSON.stringify(state.tourneyHistory))
  localStorage.setItem('tourneyBuddies', JSON.stringify(state.tourneyBuddies))
  localStorage.setItem('tourneysPlayed', state.tourneysPlayed)
  localStorage.setItem('tourneyBest', state.tourneyBest)
  localStorage.setItem('tourneyPerfect', state.tourneyPerfect)
  localStorage.setItem('albumCards', JSON.stringify(state.albumCards))
  localStorage.setItem('albumSetsDone', JSON.stringify(state.albumSetsDone))
  localStorage.setItem('albumComplete', state.albumComplete ? '1' : '0')
  localStorage.setItem('albumPacksOpened', state.albumPacksOpened)
  localStorage.setItem('teacherSets', JSON.stringify(state.teacherSets))
  localStorage.setItem('teacherDone', JSON.stringify(state.teacherDone))
  localStorage.setItem('studentResults', JSON.stringify(state.studentResults))
  localStorage.setItem('classJoined', JSON.stringify(state.classJoined))
  localStorage.setItem('classChallenges', JSON.stringify(state.classChallenges))
  localStorage.setItem('val', JSON.stringify(state.val))
  localStorage.setItem('solvedUnder5s', state.solvedUnder5s)
  localStorage.setItem('solvedAbove400', state.solvedAbove400)
  localStorage.setItem('hardestSolvedRating', state.hardestSolvedRating)
  localStorage.setItem('questsCompletedTotal', state.questsCompletedTotal)
  localStorage.setItem('hardQuestsCompletedTotal', state.hardQuestsCompletedTotal)
  localStorage.setItem('perfectDayStreak', state.perfectDayStreak)
  localStorage.setItem('bestPerfectDayStreak', state.bestPerfectDayStreak)
  localStorage.setItem('lastPerfectDayDate', state.lastPerfectDayDate)
  localStorage.setItem('dayStreak', state.dayStreak)
  localStorage.setItem('bestDayStreak', state.bestDayStreak)
  localStorage.setItem('lastStreakDay', state.lastStreakDay)
  localStorage.setItem('lostDayStreak', state.lostDayStreak)
  localStorage.setItem('streakDayHistory', JSON.stringify(state.streakDayHistory))
  localStorage.setItem('streakFreezers', state.streakFreezers)
  localStorage.setItem('streakFrozenDays', JSON.stringify(state.streakFrozenDays))
  localStorage.setItem('profileName', state.profileName)
  localStorage.setItem('ownedItems', JSON.stringify(state.ownedItems))
  localStorage.setItem('equippedIcon', state.equippedIcon)
  localStorage.setItem('equippedFrame', state.equippedFrame)
  localStorage.setItem('equippedNameStyle', state.equippedNameStyle)
  localStorage.setItem('equippedTitle', state.equippedTitle)
  localStorage.setItem('equippedPieces', state.equippedPieces)
  localStorage.setItem('equippedSound', state.equippedSound)
  localStorage.setItem('dayStats', JSON.stringify(state.dayStats))
  localStorage.setItem('recordDaySolved', state.recordDaySolved)
  localStorage.setItem('recordDayPopupDate', state.recordDayPopupDate)
  localStorage.setItem('fastestSolve', state.fastestSolve)
  localStorage.setItem('weeklySummaryWeek', state.weeklySummaryWeek)
  localStorage.setItem('tipClosedDate', state.tipClosedDate)
  localStorage.setItem('equippedEffect', state.equippedEffect)
  localStorage.setItem('endgameStars', JSON.stringify(state.endgameStars))
  localStorage.setItem('academyStars', JSON.stringify(state.academyStars))
  localStorage.setItem('academyExams', JSON.stringify(state.academyExams))
  localStorage.setItem('academyReview', JSON.stringify(state.academyReview))
  localStorage.setItem('coordBest', state.coordBest)
  localStorage.setItem('quizBest', state.quizBest)
  localStorage.setItem('monthKey', state.monthKey)
  localStorage.setItem('monthSolved', state.monthSolved)
  localStorage.setItem('monthClaimed', state.monthClaimed)
  localStorage.setItem('loginDay', state.loginDay)
  localStorage.setItem('loginLastClaim', state.loginLastClaim)
  localStorage.setItem('eventTickets', state.eventTickets)
  localStorage.setItem('eventTicketRefillAt', state.eventTicketRefillAt)
  localStorage.setItem('giftCoins', state.giftCoins)
  localStorage.setItem('eventGamesPlayed', state.eventGamesPlayed)
  localStorage.setItem('eventPerfectGames', state.eventPerfectGames)
  localStorage.setItem('giftCoinsEarnedTotal', state.giftCoinsEarnedTotal)
  localStorage.setItem('adventOpened', JSON.stringify(state.adventOpened))
  localStorage.setItem('xmasTrade', JSON.stringify(state.xmasTrade))
  localStorage.setItem('coinBoostUntil', state.coinBoostUntil)
  localStorage.setItem('yearRecapSeen', state.yearRecapSeen ? '1' : '0')
  localStorage.setItem('wheel', JSON.stringify(state.wheel))
  localStorage.setItem('pet', JSON.stringify(state.pet))
  localStorage.setItem('yearRecapClaimed', state.yearRecapClaimed ? '1' : '0')
  localStorage.setItem('treeOwned', JSON.stringify(state.treeOwned))
  localStorage.setItem('treeSlots', JSON.stringify(state.treeSlots))
  localStorage.setItem('treeToggles', JSON.stringify(state.treeToggles))
  localStorage.setItem('fwOwned', JSON.stringify(state.fwOwned))
  localStorage.setItem('fwSlots', JSON.stringify(state.fwSlots))
  localStorage.setItem('fwToggles', JSON.stringify(state.fwToggles))
  localStorage.setItem('bestStreak', state.bestStreak)
  localStorage.setItem('totalTime', state.totalTime)
  localStorage.setItem('solvedPuzzleIds', JSON.stringify(state.solvedPuzzleIds))
  localStorage.setItem('lastDailyDate', state.lastDailyDate)
  localStorage.setItem('bossWeek', state.bossWeek)
  localStorage.setItem('mastersProgress', JSON.stringify(state.mastersProgress))
  localStorage.setItem('masteryClaimed', JSON.stringify(state.masteryClaimed))
  localStorage.setItem('masteryRewardsClaimed', state.masteryRewardsClaimed)
  localStorage.setItem('mastersGamesCompleted', state.mastersGamesCompleted)
  localStorage.setItem('passStars', state.passStars)
  localStorage.setItem('passStarsTraded', state.passStarsTraded)
  localStorage.setItem('passPremium', state.passPremium)
  localStorage.setItem('passFreeClaimed', state.passFreeClaimed)
  localStorage.setItem('passPremiumClaimed', state.passPremiumClaimed)
  localStorage.setItem('trophies', state.trophies)
  localStorage.setItem('eventDailyDate', state.eventDailyDate)
  localStorage.setItem('eventDailyTasks', JSON.stringify(state.eventDailyTasks))
  localStorage.setItem('eventTasksWeek', state.eventTasksWeek)
  localStorage.setItem('eventTasks', JSON.stringify(state.eventTasks))
  localStorage.setItem('passDailyCreditDate', state.passDailyCreditDate)
  localStorage.setItem('bossAttemptsLeft', state.bossAttemptsLeft)
  localStorage.setItem('bossSolvedWeek', state.bossSolvedWeek)
  localStorage.setItem('bossSolvedTotal', state.bossSolvedTotal)
  localStorage.setItem('lastDailyShare', JSON.stringify(state.lastDailyShare))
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
  localStorage.setItem('survivalBestScore', state.survivalBestScore)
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
