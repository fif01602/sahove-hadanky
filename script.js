const game = new Chess()

// KONFETY (presunuté sem z index.html, aby to nezáviselo od poradia <script> tagov)
function launchConfetti(duration) {
  const canvas = document.getElementById('confetti-canvas')
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight

  const pieces = []
  const colors = (typeof currentTheme !== 'undefined' && currentTheme === 'night')
    ? ['#f59e0b', '#fcd34d', '#fbbf24', '#f97316', '#fb923c', '#fde68a']
    : ['#a78bfa', '#f472b6', '#34d399', '#fbbf24', '#60a5fa', '#f87171']

  for (let i = 0; i < 120; i++) {
    pieces.push({
      x: Math.random() * canvas.width,
      y: Math.random() * -canvas.height,
      w: Math.random() * 10 + 6,
      h: Math.random() * 6 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      speed: Math.random() * 3 + 2,
      angle: Math.random() * 360,
      spin: Math.random() * 4 - 2,
      drift: Math.random() * 2 - 1
    })
  }

  const end = Date.now() + duration

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    pieces.forEach(p => {
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.angle * Math.PI / 180)
      ctx.fillStyle = p.color
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h)
      ctx.restore()
      p.y += p.speed
      p.x += p.drift
      p.angle += p.spin
    })

    if (Date.now() < end) {
      requestAnimationFrame(draw)
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
    }
  }

  draw()
}

let allPuzzles = []
let remainingPuzzles = []
let currentPuzzle = null
let currentMoveIndex = 0
let puzzleSolved = false
let timer = 0
let timerInterval = null

// DENNÁ VÝZVA
let dailyChallengeMode = false
let dailyPuzzles = []
let dailyIndex = 0
let dailyScore = 0

// PUZZLE RUSH
let puzzleRushMode = false
let rushScore = 0
let rushLives = 3
let rushTimeLeft = 180
let rushTimerInterval = null
let rushBestScore = parseInt(localStorage.getItem('rushBestScore')) || 0

// OBTIAŽNOSŤ
const DIFFICULTIES = {
  all:    { min: 0,    max: 9999, label: '🌐 Všetky' },
  easy:   { min: 0,    max: 800,  label: '🟢 Easy' },
  medium: { min: 800,  max: 1500, label: '🟡 Medium' },
  hard:   { min: 1500, max: 2200, label: '🔴 Hard' },
  expert: { min: 2200, max: 9999, label: '⚫ Expert' },
}

let currentDifficulty = localStorage.getItem('difficulty') || 'all'

// TÉMY
const THEMES = {
  all:               '🌐 Všetky',
  mateIn1:           '💀 Mat v 1',
  mateIn2:           '💀 Mat v 2',
  mateIn3:           '💀 Mat v 3',
  fork:              '🍴 Vidlička',
  pin:               '📌 Väzba',
  skewer:            '🗡 Napichnutie',
  discoveredAttack:  '👁 Odhalený útok',
  hangingPiece:      '🎯 Visacia figúra',
  sacrifice:         '💎 Obeť',
  deflection:        '↩ Odvedenie',
  doubleCheck:       '⚡ Dvojitý šach',
  xRayAttack:        '🔮 RTG útok',
}

let currentThemeFilter = localStorage.getItem('themeFilter') || 'all'

const DAY_RANGES = {
  1: { min: 0,    max: 500,  label: 'Pondelok - Ľahká' },
  2: { min: 250,  max: 750,  label: 'Utorok - Mierna' },
  3: { min: 500,  max: 1000, label: 'Streda - Stredná' },
  4: { min: 750,  max: 1250, label: 'Štvrtok - Pokročilá' },
  5: { min: 1000, max: 1500, label: 'Piatok - Ťažká' },
  6: { min: 1250, max: 1750, label: 'Sobota - Veľmi ťažká' },
  0: { min: 1500, max: 2000, label: 'Nedeľa - Expertná' },
}

// ACHIEVEMENTY
const ACHIEVEMENTS = [
  { id: 'solved_10',   label: '🧩 Začiatočník',    desc: 'Vyriešil si 10 puzzle',    check: () => solvedPuzzleIds.length >= 10 },
  { id: 'solved_50',   label: '🧩 Nadšenec',       desc: 'Vyriešil si 50 puzzle',    check: () => solvedPuzzleIds.length >= 50 },
  { id: 'solved_100',  label: '🧩 Veterán',         desc: 'Vyriešil si 100 puzzle',   check: () => solvedPuzzleIds.length >= 100 },
  { id: 'solved_500',  label: '🧩 Majster',         desc: 'Vyriešil si 500 puzzle',   check: () => solvedPuzzleIds.length >= 500 },
  { id: 'solved_1000', label: '🧩 Legenda',         desc: 'Vyriešil si 1000 puzzle',  check: () => solvedPuzzleIds.length >= 1000 },
  { id: 'streak_5',    label: '🔥 Horúca séria',    desc: 'Streak 5 v rade',          check: () => bestStreak >= 5 },
  { id: 'streak_10',   label: '🔥 Neuhasiteľný',    desc: 'Streak 10 v rade',         check: () => bestStreak >= 10 },
  { id: 'streak_25',   label: '🔥 Neporaziteľný',   desc: 'Streak 25 v rade',         check: () => bestStreak >= 25 },
  { id: 'streak_50',   label: '🔥 Šachový boh',     desc: 'Streak 50 v rade',         check: () => bestStreak >= 50 },
  { id: 'rating_1200', label: '⭐ Pokročilý',        desc: 'Dosiahol si rating 1200',  check: () => playerRating >= 1200 },
  { id: 'rating_1500', label: '⭐ Expert',           desc: 'Dosiahol si rating 1500',  check: () => playerRating >= 1500 },
  { id: 'rating_2000', label: '⭐ Veľmajster',       desc: 'Dosiahol si rating 2000',  check: () => playerRating >= 2000 },
  { id: 'rating_2500', label: '⭐ Šachový génius',   desc: 'Dosiahol si rating 2500',  check: () => playerRating >= 2500 },
  { id: 'daily_7',     label: '📅 Týždenný bojovník',  desc: '7 dní dennej výzvy v rade',   check: () => dailyStreak >= 7 },
  { id: 'daily_14',    label: '📅 Dvojtýždenník',      desc: '14 dní dennej výzvy v rade',  check: () => dailyStreak >= 14 },
  { id: 'daily_30',    label: '📅 Mesačný šampión',    desc: '30 dní dennej výzvy v rade',  check: () => dailyStreak >= 30 },
  { id: 'daily_50',    label: '📅 Neúnavný hráč',      desc: '50 dní dennej výzvy v rade',  check: () => dailyStreak >= 50 },
  { id: 'daily_75',    label: '📅 Šachový maratónec',  desc: '75 dní dennej výzvy v rade',  check: () => dailyStreak >= 75 },
  { id: 'daily_100',   label: '📅 Stodenný rytier',    desc: '100 dní dennej výzvy v rade', check: () => dailyStreak >= 100 },
  { id: 'daily_150',   label: '📅 Polročný šampión',   desc: '150 dní dennej výzvy v rade', check: () => dailyStreak >= 150 },
  { id: 'daily_200',   label: '📅 Šachový asket',      desc: '200 dní dennej výzvy v rade', check: () => dailyStreak >= 200 },
  { id: 'daily_250',   label: '📅 Šachový mních',      desc: '250 dní dennej výzvy v rade', check: () => dailyStreak >= 250 },
  { id: 'daily_300',   label: '📅 Šachový guru',       desc: '300 dní dennej výzvy v rade', check: () => dailyStreak >= 300 },
  { id: 'daily_365',   label: '📅 Ročný majster',      desc: '365 dní dennej výzvy v rade', check: () => dailyStreak >= 365 },
  { id: 'rush_10',     label: '⚡ Rush Začiatočník',   desc: 'Vyriešil si 10 puzzle v Rush', check: () => rushBestScore >= 10 },
  { id: 'rush_20',     label: '⚡ Rush Expert',        desc: 'Vyriešil si 20 puzzle v Rush', check: () => rushBestScore >= 20 },
  { id: 'rush_30',     label: '⚡ Rush Majster',       desc: 'Vyriešil si 30 puzzle v Rush', check: () => rushBestScore >= 30 },
]

const DAILY_QUEST_POOL = [
  { id: 'd_solve3',   label: '🧩 Vyrieš 3 puzzle',                       type: 'solve',           target: 3,  reward: 5 },
  { id: 'd_solve6',   label: '🧩 Vyrieš 6 puzzle',                       type: 'solve',           target: 6,  reward: 10 },
  { id: 'd_nohint3',  label: '🎯 Vyrieš 3 puzzle bez nápovedy',          type: 'solve_no_hint',   target: 3,  reward: 8 },
  { id: 'd_fast2',    label: '⚡ Vyrieš 2 puzzle pod 15 sekúnd',         type: 'solve_fast',      target: 2,  reward: 8 },
  { id: 'd_mate2',    label: '💀 Vyrieš 2 matové puzzle',                type: 'solve_theme_mate',target: 2,  reward: 6 },
  { id: 'd_streak3',  label: '🔥 Dosiahni streak 3',                     type: 'streak_reach',    target: 3,  reward: 6 },
  { id: 'd_rush5',    label: '⚡ Vyrieš 5 puzzle v Puzzle Rush',         type: 'rush_solve',      target: 5,  reward: 8 },
]

const WEEKLY_QUEST_POOL = [
  { id: 'w_solve20',  label: '🧩 Vyrieš 20 puzzle',                      type: 'solve',           target: 20, reward: 25 },
  { id: 'w_solve40',  label: '🧩 Vyrieš 40 puzzle',                      type: 'solve',           target: 40, reward: 45 },
  { id: 'w_nohint10', label: '🎯 Vyrieš 10 puzzle bez nápovedy',         type: 'solve_no_hint',   target: 10, reward: 30 },
  { id: 'w_streak10', label: '🔥 Dosiahni streak 10',                    type: 'streak_reach',    target: 10, reward: 25 },
  { id: 'w_daily5',   label: '📅 Splň dennú výzvu 5-krát',               type: 'daily_completed', target: 5,  reward: 30 },
  { id: 'w_rush15',   label: '⚡ Vyrieš 15 puzzle v Puzzle Rush',        type: 'rush_solve',      target: 15, reward: 25 },
]

// NAČÍTAJ Z LOCALSTORAGE
let playerRating = parseInt(localStorage.getItem('playerRating')) || 1000
let score = parseInt(localStorage.getItem('score')) || 0
let streak = parseInt(localStorage.getItem('streak')) || 0
let bonusPoints = parseInt(localStorage.getItem('bonusPoints')) || 0
let bestStreak = parseInt(localStorage.getItem('bestStreak')) || 0
let totalTime = parseInt(localStorage.getItem('totalTime')) || 0
let solvedPuzzleIds = JSON.parse(localStorage.getItem('solvedPuzzleIds')) || []
let lastDailyDate = localStorage.getItem('lastDailyDate') || ''
let dailyCompleted = localStorage.getItem('dailyCompleted') === 'true'
let ratingHistory = JSON.parse(localStorage.getItem('ratingHistory')) || [1000]
let unlockedAchievements = JSON.parse(localStorage.getItem('unlockedAchievements')) || []
let dailyStreak = parseInt(localStorage.getItem('dailyStreak')) || 0
let lastDailyStreakDate = localStorage.getItem('lastDailyStreakDate') || ''
let puzzleHistory = JSON.parse(localStorage.getItem('puzzleHistory')) || []
let dailyQuestDate = localStorage.getItem('dailyQuestDate') || ''
let dailyQuests = JSON.parse(localStorage.getItem('dailyQuests')) || []
let weeklyQuestWeekStart = localStorage.getItem('weeklyQuestWeekStart') || ''
let weeklyQuests = JSON.parse(localStorage.getItem('weeklyQuests')) || []
let hintUsedThisPuzzle = false

// AUDIO
const audioCtx = new (window.AudioContext || window.webkitAudioContext)()

function playTone(frequency, duration, type = 'sine', volume = 0.3) {
  const oscillator = audioCtx.createOscillator()
  const gainNode = audioCtx.createGain()
  oscillator.connect(gainNode)
  gainNode.connect(audioCtx.destination)
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, audioCtx.currentTime)
  gainNode.gain.setValueAtTime(volume, audioCtx.currentTime)
  gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration)
  oscillator.start(audioCtx.currentTime)
  oscillator.stop(audioCtx.currentTime + duration)
}

function soundCorrect() { playTone(520, 0.15) }
function soundWrong() { playTone(180, 0.3, 'sawtooth', 0.2) }
function soundSolved() {
  playTone(520, 0.15)
  setTimeout(() => playTone(660, 0.15), 150)
  setTimeout(() => playTone(780, 0.25), 300)
}
function soundAchievement() {
  playTone(400, 0.1)
  setTimeout(() => playTone(600, 0.1), 100)
  setTimeout(() => playTone(800, 0.1), 200)
  setTimeout(() => playTone(1000, 0.2), 300)
}

// ULOŽENIE
function saveAll() {
  localStorage.setItem('playerRating', playerRating)
  localStorage.setItem('score', score)
  localStorage.setItem('streak', streak)
  localStorage.setItem('bonusPoints', bonusPoints)
  localStorage.setItem('bestStreak', bestStreak)
  localStorage.setItem('totalTime', totalTime)
  localStorage.setItem('solvedPuzzleIds', JSON.stringify(solvedPuzzleIds))
  localStorage.setItem('lastDailyDate', lastDailyDate)
  localStorage.setItem('dailyCompleted', dailyCompleted)
  localStorage.setItem('ratingHistory', JSON.stringify(ratingHistory))
  localStorage.setItem('unlockedAchievements', JSON.stringify(unlockedAchievements))
  localStorage.setItem('dailyStreak', dailyStreak)
  localStorage.setItem('lastDailyStreakDate', lastDailyStreakDate)
  localStorage.setItem('puzzleHistory', JSON.stringify(puzzleHistory))
  localStorage.setItem('difficulty', currentDifficulty)
  localStorage.setItem('rushBestScore', rushBestScore)
  localStorage.setItem('themeFilter', currentThemeFilter)
  localStorage.setItem('dailyQuestDate', dailyQuestDate)
  localStorage.setItem('dailyQuests', JSON.stringify(dailyQuests))
  localStorage.setItem('weeklyQuestWeekStart', weeklyQuestWeekStart)
  localStorage.setItem('weeklyQuests', JSON.stringify(weeklyQuests))
}

// RESET
function resetAll() {
  localStorage.clear()
  location.reload()
}

function resetStats() {
  if (!confirm('Resetovať skóre, streak a bonusy? Rating a vyriešené puzzle zostanú.')) return
  score = 0
  streak = 0
  bestStreak = 0
  bonusPoints = 0
  totalTime = 0
  puzzleHistory = []
  saveAll()
  updateScore()
  updateStreak()
  updateBestStreak()
  updateBonusPoints()
  updateTotalSolved()
  document.getElementById('status').innerHTML = '🔄 Štatistiky resetované!'
}

// PUZZLE RUSH
function startPuzzleRush() {
  if (dailyChallengeMode) return

  puzzleRushMode = true
  rushScore = 0
  rushLives = 3
  rushTimeLeft = 180

  document.getElementById('rushPanel').style.display = 'block'
  document.getElementById('rushBtn').style.display = 'none'
  document.getElementById('stats').style.display = 'none'
  document.getElementById('ratingGraph').style.display = 'none'
  document.getElementById('achievementsPanel').style.display = 'none'
  document.getElementById('historyPanel').style.display = 'none'

  updateRushDisplay()

  clearInterval(rushTimerInterval)
  rushTimerInterval = setInterval(() => {
    rushTimeLeft--
    updateRushDisplay()
    if (rushTimeLeft <= 0) {
      endPuzzleRush()
    }
  }, 1000)

  loadRushPuzzle()
}

function loadRushPuzzle() {
  if (allPuzzles.length === 0) return

  const index = Math.floor(Math.random() * allPuzzles.length)
  currentPuzzle = allPuzzles[index]
  currentMoveIndex = 0
  hintUsedThisPuzzle = false
  puzzleSolved = false

  game.load(currentPuzzle.fen)
  board.orientation(game.turn() === 'w' ? 'white' : 'black')
  board.position(game.fen(), true)
  removeHighlights()

  document.getElementById('status').innerHTML = ''
  document.getElementById('refreshBtn').style.display = 'none'
  document.getElementById('solutionBtn').style.display = 'none'

  updateTurn()
  updateRating()
}

function updateRushDisplay() {
  const minutes = Math.floor(rushTimeLeft / 60)
  const seconds = rushTimeLeft % 60
  const timeStr = minutes + ':' + (seconds < 10 ? '0' : '') + seconds
  const hearts = '❤️'.repeat(rushLives) + '🖤'.repeat(3 - rushLives)

  document.getElementById('rushInfo').innerHTML =
    '⚡ Rush: ' + rushScore + ' puzzle | ' + hearts + ' | ⏱ ' + timeStr

  if (rushTimeLeft <= 30) {
    document.getElementById('rushInfo').style.color = '#f87171'
  } else {
    document.getElementById('rushInfo').style.color = ''
  }
}

function endPuzzleRush() {
  clearInterval(rushTimerInterval)
  puzzleRushMode = false

  if (rushScore > rushBestScore) {
    rushBestScore = rushScore
  }

  saveAll()
  checkAchievements()
  launchConfetti(3000)

  document.getElementById('rushPanel').style.display = 'none'
  document.getElementById('rushBtn').style.display = 'inline-block'

  const statsEl = document.getElementById('stats')
  statsEl.style.display = 'block'
  statsEl.innerHTML = `
    <h2>⚡ Puzzle Rush dokončený!</h2>
    <div class="stats-grid">
      <div class="stat-item">
        <span class="stat-label">✅ Vyriešené</span>
        <span class="stat-value">${rushScore}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">🏆 Rekord</span>
        <span class="stat-value">${rushBestScore}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">❤️ Zostatok životov</span>
        <span class="stat-value">${rushLives} / 3</span>
      </div>
    </div>
    <button onclick="startPuzzleRush()" style="margin-top:16px; margin-right:8px;">
      ⚡ Hrať znova
    </button>
    <button onclick="exitPuzzleRush()" style="margin-top:16px;">
      🎮 Späť na normálnu hru
    </button>
  `
}

function exitPuzzleRush() {
  puzzleRushMode = false
  clearInterval(rushTimerInterval)
  document.getElementById('rushPanel').style.display = 'none'
  document.getElementById('rushBtn').style.display = 'inline-block'
  document.getElementById('stats').style.display = 'none'
  applyFilter()
  loadRandomPuzzle()
}

// OBTIAŽNOSŤ
function setDifficulty(key) {
  if (dailyChallengeMode || puzzleRushMode) return

  currentDifficulty = key
  saveAll()
  applyFilter()

  document.querySelectorAll('.diff-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.diff === key)
  })

  if (remainingPuzzles.length === 0) {
    document.getElementById('status').innerHTML = '⚠️ Žiadne puzzle pre túto obtiažnosť!'
  } else {
    loadRandomPuzzle()
  }
}

function initDifficultyButtons() {
  document.querySelectorAll('.diff-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.diff === currentDifficulty)
  })
}

// FILTER TÉM
function setThemeFilter(key) {
  if (dailyChallengeMode || puzzleRushMode) return

  currentThemeFilter = key
  saveAll()
  applyFilter()

  document.querySelectorAll('.theme-filter-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.theme === key)
  })

  if (remainingPuzzles.length === 0) {
    document.getElementById('status').innerHTML = '⚠️ Žiadne puzzle pre túto tému!'
  } else {
    loadRandomPuzzle()
  }
}

function initThemeButtons() {
  document.querySelectorAll('.theme-filter-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.theme === currentThemeFilter)
  })
}

// HISTÓRIA
function addToHistory(correct) {
  puzzleHistory.unshift({
    rating: currentPuzzle.rating,
    fen: currentPuzzle.fen,
    moves: currentPuzzle.moves,
    time: timer,
    correct: correct
  })
  if (puzzleHistory.length > 10) puzzleHistory.pop()
  saveAll()
  if (document.getElementById('historyPanel').style.display === 'block') {
    renderHistory()
  }
}

function renderHistory() {
  const el = document.getElementById('historyList')
  if (!el) return

  if (puzzleHistory.length === 0) {
    el.innerHTML = '<p style="color:rgba(255,255,255,0.5);text-align:center;">Zatiaľ žiadna história</p>'
    return
  }

  el.innerHTML = puzzleHistory.map((p, i) => `
    <div class="history-item ${p.correct ? 'history-correct' : 'history-wrong'}">
      <div class="history-info">
        <span class="history-result">${p.correct ? '✅' : '❌'}</span>
        <span class="history-rating">⭐ ${p.rating}</span>
        <span class="history-time">⏱ ${p.time}s</span>
      </div>
      <button class="history-btn" onclick="replayPuzzle(${i})">🔄 Znovu</button>
    </div>
  `).join('')
}

function toggleHistory() {
  const el = document.getElementById('historyPanel')
  if (el.style.display === 'none' || el.style.display === '') {
    el.style.display = 'block'
    renderHistory()
  } else {
    el.style.display = 'none'
  }
}

function replayPuzzle(index) {
  const p = puzzleHistory[index]
  if (!p) return

  currentPuzzle = { fen: p.fen, moves: p.moves, rating: p.rating }
  currentMoveIndex = 0
  hintUsedThisPuzzle = false
  puzzleSolved = false

  game.load(currentPuzzle.fen)
  board.orientation(game.turn() === 'w' ? 'white' : 'black')
  board.position(game.fen(), true)
  removeHighlights()

  document.getElementById('status').innerHTML = '🔄 Opakuješ puzzle z histórie'
  document.getElementById('refreshBtn').style.display = 'none'
  document.getElementById('solutionBtn').style.display = 'none'
  document.getElementById('historyPanel').style.display = 'none'

  updateTurn()
  updateRating()
  startTimer()
}

// DENNÝ STREAK
function updateDailyStreak() {
  const today = getTodayString()
  if (lastDailyStreakDate === today) return

  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  const yesterdayStr = yesterday.toISOString().slice(0, 10)

  if (lastDailyStreakDate === yesterdayStr) {
    dailyStreak++
  } else {
    dailyStreak = 1
  }

  lastDailyStreakDate = today
  saveAll()
  checkAchievements()
  updateDailyStreakDisplay()
}

function updateDailyStreakDisplay() {
  const el = document.getElementById('dailyStreakInfo')
  if (el) el.innerHTML = '📅 Denný: ' + dailyStreak + ' dní'
}

// ACHIEVEMENTY
function checkAchievements() {
  ACHIEVEMENTS.forEach(a => {
    if (!unlockedAchievements.includes(a.id) && a.check()) {
      unlockedAchievements.push(a.id)
      soundAchievement()
      showAchievementPopup(a)
      saveAll()
    }
  })
  renderAchievements()
}

function renderAchievements() {
  const el = document.getElementById('achievementsList')
  if (!el) return

  const header = document.getElementById('achievementsHeader')
  if (header) {
    header.innerHTML = '🏅 Achievementy (' + unlockedAchievements.length + ' / ' + ACHIEVEMENTS.length + ')'
  }

  el.innerHTML = ACHIEVEMENTS.map(a => {
    const unlocked = unlockedAchievements.includes(a.id)
    return `
      <div class="achievement-item ${unlocked ? 'unlocked' : 'locked'}">
        <div class="achievement-icon">${unlocked ? a.label.split(' ')[0] : '🔒'}</div>
        <div class="achievement-text">
          <div class="achievement-name">${unlocked ? a.label : '???'}</div>
          <div class="achievement-desc">${unlocked ? a.desc : 'Ešte nezískaný'}</div>
        </div>
      </div>
    `
  }).join('')
}

function toggleAchievements() {
  const el = document.getElementById('achievementsPanel')
  if (el.style.display === 'none' || el.style.display === '') {
    el.style.display = 'block'
    renderAchievements()
  } else {
    el.style.display = 'none'
  }
}

// TÉMA PUZZLE
function updateRating() {
  document.getElementById('rating').innerHTML = '⭐ Rating puzzle: ' + currentPuzzle.rating
  const themeEl = document.getElementById('theme')
  if (themeEl) {
    themeEl.innerHTML = ''
    themeEl.style.display = 'none'
  }
}

function showTheme() {
  const themeEl = document.getElementById('theme')
  if (!themeEl || !currentPuzzle.theme) return
  const themes = currentPuzzle.theme
    .split(' ')
    .map(t => '<span class="theme-tag">' + t + '</span>')
    .join(' ')
  themeEl.innerHTML = '🏷 ' + themes
  themeEl.style.display = 'block'
}

// ELO
function calcElo(playerRating, puzzleRating, won) {
  const K = 32
  const expected = 1 / (1 + Math.pow(10, (puzzleRating - playerRating) / 400))
  const result = won ? 1 : 0
  const change = Math.round(K * (result - expected))
  return change
}

function displayPlayerRating() {
  document.getElementById('playerRating').innerHTML = '🏆 Rating: ' + playerRating
}

function updatePlayerRating(won) {
  const puzzleRating = parseInt(currentPuzzle.rating)
  const change = calcElo(playerRating, puzzleRating, won)
  playerRating = Math.max(0, playerRating + change)
  ratingHistory.push(playerRating)
  const sign = change >= 0 ? '+' : ''
  document.getElementById('playerRating').innerHTML =
    '🏆 Rating: ' + playerRating +
    ' <span style="color:' + (change >= 0 ? 'green' : 'red') + '">' +
    sign + change + '</span>'
  saveAll()
  checkAchievements()
}

// TIME ATTACK
function getTimeBonus() {
  if (timer <= 10) return 3
  if (timer <= 30) return 2
  if (timer <= 60) return 1
  return 0
}

function updateBonusPoints() {
  document.getElementById('bonusPoints').innerHTML = '⚡ Bonus: ' + bonusPoints
}

function updateBestStreak() {
  document.getElementById('bestStreak').innerHTML = '🥇 Najlepší streak: ' + bestStreak
}

function updateTotalSolved() {
  document.getElementById('totalSolved').innerHTML = '📊 Celkovo: ' + solvedPuzzleIds.length
  updateProgressBar()
}

function updateProgressBar() {
  const total = allPuzzles.length
  if (total === 0) return
  const percent = Math.round((solvedPuzzleIds.length / total) * 100)
  const bar = document.getElementById('progressBar')
  const label = document.getElementById('progressLabel')
  if (bar) bar.style.width = percent + '%'
  if (label) label.textContent = percent + '% (' + solvedPuzzleIds.length + ' / ' + total + ')'
}

// GRAF RATINGU
function toggleGraph() {
  const graphEl = document.getElementById('ratingGraph')
  if (graphEl.style.display === 'none' || graphEl.style.display === '') {
    graphEl.style.display = 'block'
    drawRatingGraph()
  } else {
    graphEl.style.display = 'none'
  }
}
function drawRatingGraph() {
  const canvas = document.getElementById('graphCanvas')
  const ctx = canvas.getContext('2d')
  const W = canvas.width
  const H = canvas.height
  const pad = 50

  ctx.clearRect(0, 0, W, H)

  const data = ratingHistory
  if (data.length < 2) {
    ctx.fillStyle = 'rgba(255,255,255,0.5)'
    ctx.font = '16px Arial'
    ctx.textAlign = 'center'
    ctx.fillText('Zatiaľ málo dát — zahraj viac puzzle!', W / 2, H / 2)
    return
  }

  const minVal = Math.min(...data) - 50
  const maxVal = Math.max(...data) + 50
  const xStep = (W - pad * 2) / (data.length - 1)

  function toX(i) { return pad + i * xStep }
  function toY(v) { return H - pad - ((v - minVal) / (maxVal - minVal)) * (H - pad * 2) }

  ctx.strokeStyle = 'rgba(255,255,255,0.08)'
  ctx.lineWidth = 1
  for (let i = 0; i <= 5; i++) {
    const y = pad + (i / 5) * (H - pad * 2)
    ctx.beginPath()
    ctx.moveTo(pad, y)
    ctx.lineTo(W - pad, y)
    ctx.stroke()
    const val = Math.round(maxVal - (i / 5) * (maxVal - minVal))
    ctx.fillStyle = 'rgba(255,255,255,0.4)'
    ctx.font = '12px Arial'
    ctx.textAlign = 'right'
    ctx.fillText(val, pad - 6, y + 4)
  }

  const gradient = ctx.createLinearGradient(0, pad, 0, H - pad)
  gradient.addColorStop(0, 'rgba(167, 139, 250, 0.4)')
  gradient.addColorStop(1, 'rgba(167, 139, 250, 0)')

  ctx.beginPath()
  ctx.moveTo(toX(0), toY(data[0]))
  data.forEach((v, i) => { ctx.lineTo(toX(i), toY(v)) })
  ctx.lineTo(toX(data.length - 1), H - pad)
  ctx.lineTo(toX(0), H - pad)
  ctx.closePath()
  ctx.fillStyle = gradient
  ctx.fill()

  ctx.beginPath()
  ctx.moveTo(toX(0), toY(data[0]))
  data.forEach((v, i) => { ctx.lineTo(toX(i), toY(v)) })
  ctx.strokeStyle = '#a78bfa'
  ctx.lineWidth = 2.5
  ctx.lineJoin = 'round'
  ctx.stroke()

  data.forEach((v, i) => {
    ctx.beginPath()
    ctx.arc(toX(i), toY(v), 4, 0, Math.PI * 2)
    ctx.fillStyle = '#a78bfa'
    ctx.fill()
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 1.5
    ctx.stroke()
  })

  ctx.fillStyle = '#fff'
  ctx.font = 'bold 14px Arial'
  ctx.textAlign = 'center'
  ctx.fillText('Rating: ' + data[data.length - 1], toX(data.length - 1), toY(data[data.length - 1]) - 12)
}

// SEED podľa dátumu
function seededRandom(seed) {
  let s = seed
  return function () {
    s = (s * 1664525 + 1013904223) & 0xffffffff
    return (s >>> 0) / 0xffffffff
  }
}

function getTodaySeed() {
  const now = new Date()
  return now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate()
}

function getTodayString() {
  const now = new Date()
  return now.toISOString().slice(0, 10)
}

// DENNÁ VÝZVA
function startDailyChallenge() {
  const today = getTodayString()
  const dayOfWeek = new Date().getDay()
  const range = DAY_RANGES[dayOfWeek]

  if (dailyCompleted && lastDailyDate === today) {
    document.getElementById('status').innerHTML =
      '✅ Dennú výzvu si už dnes splnil! Príď zajtra.'
    return
  }

  dailyChallengeMode = true
  dailyIndex = 0
  dailyScore = 0
  lastDailyDate = today

  const seed = getTodaySeed()
  const rng = seededRandom(seed)

  const filtered = allPuzzles.filter(p => {
    const r = parseInt(p.rating)
    return r >= range.min && r <= range.max
  })

  const shuffled = [...filtered].sort(() => rng() - 0.5)
  dailyPuzzles = shuffled.slice(0, 5)

  if (dailyPuzzles.length === 0) {
    document.getElementById('status').innerHTML = '⚠️ Žiadne puzzle pre dnešnú výzvu!'
    dailyChallengeMode = false
    return
  }

  document.getElementById('dailyBtn').style.display = 'none'
  document.getElementById('rushBtn').style.display = 'none'
  document.getElementById('dailyInfo').style.display = 'block'
  document.getElementById('dailyLabel').innerHTML = '📅 Denná výzva: ' + range.label
  document.getElementById('dailyProgress').innerHTML = 'Puzzle 1 / ' + dailyPuzzles.length

  document.getElementById('stats').style.display = 'none'
  document.getElementById('ratingGraph').style.display = 'none'
  document.getElementById('achievementsPanel').style.display = 'none'
  document.getElementById('historyPanel').style.display = 'none'
  loadDailyPuzzle()
  saveAll()
}

function loadDailyPuzzle() {
  if (dailyIndex >= dailyPuzzles.length) {
    endDailyChallenge()
    return
  }

  currentPuzzle = dailyPuzzles[dailyIndex]
  currentMoveIndex = 0
  hintUsedThisPuzzle = false
  puzzleSolved = false

  game.load(currentPuzzle.fen)
  board.orientation(game.turn() === 'w' ? 'white' : 'black')
  board.position(game.fen(), true)
  removeHighlights()

  document.getElementById('status').innerHTML = ''
  document.getElementById('refreshBtn').style.display = 'none'
  document.getElementById('solutionBtn').style.display = 'none'
  document.getElementById('dailyProgress').innerHTML =
    'Puzzle ' + (dailyIndex + 1) + ' / ' + dailyPuzzles.length
  updateTurn()
  updateRating()
  startTimer()
}

function endDailyChallenge() {
  stopTimer()
  dailyChallengeMode = false
  dailyCompleted = true
  lastDailyDate = getTodayString()

  updateDailyStreak()
  updateQuestProgress('daily_completed')
  saveAll()
  launchConfetti(5000)

  document.getElementById('dailyInfo').style.display = 'none'
  document.getElementById('dailyBtn').style.display = 'inline-block'
  document.getElementById('rushBtn').style.display = 'inline-block'
  document.getElementById('dailyBtn').textContent = '✅ Výzva splnená!'
  document.getElementById('dailyBtn').disabled = true

  const statsEl = document.getElementById('stats')
  statsEl.style.display = 'block'
  statsEl.innerHTML = `
    <h2>📅 Denná výzva dokončená!</h2>
    <div class="stats-grid">
      <div class="stat-item">
        <span class="stat-label">✅ Vyriešené</span>
        <span class="stat-value">${dailyScore} / ${dailyPuzzles.length}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">🏆 Tvoj rating</span>
        <span class="stat-value">${playerRating}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">📅 Denný streak</span>
        <span class="stat-value">${dailyStreak} dní</span>
      </div>
    </div>
    <button onclick="exitDailyChallenge()" style="margin-top:20px;">
      🎮 Späť na normálnu hru
    </button>
  `
}

function exitDailyChallenge() {
  dailyChallengeMode = false
  document.getElementById('stats').style.display = 'none'
  document.getElementById('dailyInfo').style.display = 'none'
  applyFilter()
  loadRandomPuzzle()
}

// ŠTATISTIKY
function showStats() {
  const avgTime = solvedPuzzleIds.length > 0
    ? Math.round(totalTime / solvedPuzzleIds.length)
    : 0

  const statsEl = document.getElementById('stats')
  statsEl.style.display = 'block'
  statsEl.innerHTML = `
    <h2>🎉 Všetky puzzle vyriešené!</h2>
    <div class="stats-grid">
      <div class="stat-item">
        <span class="stat-label">🏆 Finálny rating</span>
        <span class="stat-value">${playerRating}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">✅ Vyriešené puzzle</span>
        <span class="stat-value">${solvedPuzzleIds.length}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">🔥 Najlepší streak</span>
        <span class="stat-value">${bestStreak}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">⚡ Rush rekord</span>
        <span class="stat-value">${rushBestScore}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">⏱ Priemerný čas</span>
        <span class="stat-value">${avgTime}s</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">⏱ Celkový čas</span>
        <span class="stat-value">${Math.round(totalTime / 60)} min</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">📅 Denný streak</span>
        <span class="stat-value">${dailyStreak} dní</span>
      </div>
    </div>
    <button onclick="resetAll()" style="margin-top:20px;">
      🔄 Začať odznova
    </button>
  `
}

/* Funkcia denny a tyzdenny quest - zaciatok */
function getWeekStartString() {
  const now = new Date()
  const day = now.getDay()
  const diff = (day === 0 ? -6 : 1) - day
  const monday = new Date(now)
  monday.setDate(now.getDate() + diff)
  return monday.toISOString().slice(0, 10)
}

function pickQuests(pool, seed, count) {
  const rng = seededRandom(seed)
  const shuffled = [...pool].sort(() => rng() - 0.5)
  return shuffled.slice(0, count).map(q => ({ ...q, progress: 0, completed: false }))
}

function initQuests() {
  const today = getTodayString()
  if (dailyQuestDate !== today) {
    dailyQuestDate = today
    dailyQuests = pickQuests(DAILY_QUEST_POOL, getTodaySeed() + 1, 3)
  }

  const weekStart = getWeekStartString()
  if (weeklyQuestWeekStart !== weekStart) {
    weeklyQuestWeekStart = weekStart
    const weekSeed = parseInt(weekStart.replace(/-/g, ''))
    weeklyQuests = pickQuests(WEEKLY_QUEST_POOL, weekSeed, 3)
  }

  saveAll()
  renderQuests()
}

function completeQuest(q) {
  q.completed = true
  bonusPoints += q.reward
  updateBonusPoints()
  soundAchievement()
  showAchievementPopup({ label: '🎯 Quest splnený!', desc: q.label + ' (+' + q.reward + ' bodov)' })
}

function updateQuestProgress(type, amount = 1) {
  ;[dailyQuests, weeklyQuests].forEach(list => {
    list.forEach(q => {
      if (q.type !== type || q.completed) return
      q.progress = Math.min(q.target, q.progress + amount)
      if (q.progress >= q.target) completeQuest(q)
    })
  })
  saveAll()
  renderQuests()
}

function updateQuestStreak(currentStreak) {
  ;[dailyQuests, weeklyQuests].forEach(list => {
    list.forEach(q => {
      if (q.type !== 'streak_reach' || q.completed) return
      q.progress = Math.max(q.progress, Math.min(q.target, currentStreak))
      if (q.progress >= q.target) completeQuest(q)
    })
  })
  saveAll()
  renderQuests()
}

function questItemHtml(q) {
  const percent = Math.round((q.progress / q.target) * 100)
  return `
    <div class="quest-item ${q.completed ? 'quest-done' : ''}">
      <div class="quest-top">
        <span class="quest-label">${q.completed ? '✅' : '⬜'} ${q.label}</span>
        <span class="quest-reward">+${q.reward}⚡</span>
      </div>
      <div class="quest-track"><div class="quest-bar" style="width:${percent}%"></div></div>
      <div class="quest-progress">${q.progress} / ${q.target}</div>
    </div>
  `
}

function renderQuests() {
  const dailyEl = document.getElementById('dailyQuestsList')
  const weeklyEl = document.getElementById('weeklyQuestsList')
  if (!dailyEl || !weeklyEl) return
  dailyEl.innerHTML = dailyQuests.map(questItemHtml).join('')
  weeklyEl.innerHTML = weeklyQuests.map(questItemHtml).join('')
}

function toggleQuests() {
  const el = document.getElementById('questsPanel')
  if (el.style.display === 'none' || el.style.display === '') {
    el.style.display = 'block'
    renderQuests()
  } else {
    el.style.display = 'none'
  }
}
/* Funkcia denny a tyzdenny quest - koniec */


fetch('puzzles.json')
  .then(response => response.json())
  .then(data => {
    allPuzzles = data

    const today = getTodayString()
    if (dailyCompleted && lastDailyDate === today) {
      document.getElementById('dailyBtn').textContent = '✅ Výzva splnená!'
      document.getElementById('dailyBtn').disabled = true
    }

    initDifficultyButtons()
    initThemeButtons()
    applyFilter()
    loadRandomPuzzle()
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

function applyFilter() {
  const diff = DIFFICULTIES[currentDifficulty]
  remainingPuzzles = allPuzzles.filter(p => {
    const r = parseInt(p.rating)
    const matchDiff = r >= diff.min && r <= diff.max
    const matchTheme = currentThemeFilter === 'all' || (p.theme && p.theme.includes(currentThemeFilter))
    return matchDiff && matchTheme && !solvedPuzzleIds.includes(p.fen)
  })
  remainingPuzzles.sort(() => Math.random() - 0.5)
  updatePuzzleNumber()
}

function startTimer() {
  clearInterval(timerInterval)
  timer = 0
  updateTimer()
  timerInterval = setInterval(() => {
    timer++
    updateTimer()
  }, 1000)
}

function stopTimer() { clearInterval(timerInterval) }

function updateTimer() {
  document.getElementById('timer').innerHTML = '⏱ Čas: ' + timer + 's'
}

function updateScore() {
  document.getElementById('score').innerHTML = '✅ Správne: ' + score
}

function updateStreak() {
  document.getElementById('streak').innerHTML = '🔥 Streak: ' + streak
}

function updatePuzzleNumber() {
  document.getElementById('puzzleNumber').innerHTML = '📚 Zostáva: ' + remainingPuzzles.length
}

function updateTurn() {
  if (game.turn() === 'w') {
    document.getElementById('turn').innerHTML = '⚪ Na ťahu: Biely'
  } else {
    document.getElementById('turn').innerHTML = '⚫ Na ťahu: Čierny'
  }
}

function removeHighlights() {
  const squares = document.querySelectorAll('#board .square-55d63')
  squares.forEach(square => { square.style.background = '' })
}

function highlightMove(from, to) {
  removeHighlights()
  const fromSquare = document.querySelector('.square-' + from)
  const toSquare = document.querySelector('.square-' + to)
  if (fromSquare) fromSquare.style.background = '#f7ec74'
  if (toSquare) toSquare.style.background = '#f7ec74'
}

function showHint() {
  if (puzzleRushMode) return
  hintUsedThisPuzzle = true
  const expectedMove = currentPuzzle.moves[currentMoveIndex]
  const from = expectedMove.substring(0, 2)
  const fromSquare = document.querySelector('.square-' + from)
  if (fromSquare) fromSquare.style.background = '#74c0f7'
  setTimeout(() => { removeHighlights() }, 1500)
  streak = 0
  updateStreak()
  saveAll()
}

function showSolution() {
  if (puzzleRushMode) return
  stopTimer()
  streak = 0
  updateStreak()
  updatePlayerRating(false)

  document.getElementById('solutionBtn').style.display = 'none'
  document.getElementById('refreshBtn').style.display = 'none'
  document.getElementById('status').innerHTML = '👁 Riešenie...'

  const remainingMoves = currentPuzzle.moves.slice(currentMoveIndex)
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

function loadRandomPuzzle() {
  puzzleSolved = false

  if (remainingPuzzles.length === 0) {
    stopTimer()
    showStats()
    return
  }

  const index = Math.floor(Math.random() * remainingPuzzles.length)
  currentPuzzle = remainingPuzzles[index]
  remainingPuzzles.splice(index, 1)
  currentMoveIndex = 0
  hintUsedThisPuzzle = false

  game.load(currentPuzzle.fen)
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
  startTimer()
}

function onDrop(source, target) {
  const move = game.move({
    from: source,
    to: target,
    promotion: 'q'
  })

  if (move === null) return 'snapback'

  const playedMove = source + target + (move.promotion ? move.promotion : '')
  const expectedMove = currentPuzzle.moves[currentMoveIndex]

  // ZLÝ ŤAH
  if (playedMove !== expectedMove) {
    soundWrong()
    game.undo()
    board.position(game.fen(), true)

    if (puzzleRushMode) {
      rushLives--
      updateRushDisplay()
      document.getElementById('status').innerHTML = '❌ Nesprávny ťah!'
      if (rushLives <= 0) {
        setTimeout(() => endPuzzleRush(), 800)
      } else {
        setTimeout(() => {
          game.load(currentPuzzle.fen)
          board.orientation(game.turn() === 'w' ? 'white' : 'black')
          board.position(game.fen(), true)
          removeHighlights()
          currentMoveIndex = 0
          document.getElementById('status').innerHTML = ''
          updateTurn()
        }, 800)
      }
      return
    }

    streak = 0
    updateStreak()
    updatePlayerRating(false)
    addToHistory(false)
    document.getElementById('status').innerHTML = '❌ Nesprávny ťah'
    document.getElementById('refreshBtn').style.display = 'inline-block'
    document.getElementById('solutionBtn').style.display = 'inline-block'
    saveAll()
    return
  }

  // SPRÁVNY ŤAH
  soundCorrect()
  highlightMove(source, target)
  currentMoveIndex++

  if (!puzzleRushMode) {
    document.getElementById('refreshBtn').style.display = 'inline-block'
    document.getElementById('solutionBtn').style.display = 'none'
  }

  // PUZZLE HOTOVÉ
  if (currentMoveIndex >= currentPuzzle.moves.length) {

    if (puzzleRushMode) {
      rushScore++
      updateQuestProgress('rush_solve')
      soundSolved()
      updateRushDisplay()
      document.getElementById('status').innerHTML = '✅ +1 (' + rushScore + ')'
      setTimeout(() => {
        document.getElementById('status').innerHTML = ''
        loadRushPuzzle()
      }, 600)
      return
    }

    stopTimer()
    puzzleSolved = true
    showTheme()
    launchConfetti(2000)

    if (!dailyChallengeMode) {
      score++
      streak++

      if (streak > bestStreak) {
        bestStreak = streak
        updateBestStreak()
      }

      totalTime += timer

      if (!solvedPuzzleIds.includes(currentPuzzle.fen)) {
        solvedPuzzleIds.push(currentPuzzle.fen)
        updateTotalSolved()
      }

      addToHistory(true)
      soundSolved()
      updateScore()
      updateStreak()
      updatePlayerRating(true)
      checkAchievements()
      updateQuestProgress('solve')
      if (!hintUsedThisPuzzle) updateQuestProgress('solve_no_hint')
      if (timer <= 15) updateQuestProgress('solve_fast')
      if (currentPuzzle.theme && currentPuzzle.theme.includes('mate')) updateQuestProgress('solve_theme_mate')
      updateQuestStreak(streak)

      const bonus = getTimeBonus()
      bonusPoints += bonus
      updateBonusPoints()

      let bonusText = ''
      if (bonus === 3) bonusText = ' ⚡ Neuveriteľne rýchlo! +3 body'
      else if (bonus === 2) bonusText = ' ⚡ Rýchlo! +2 body'
      else if (bonus === 1) bonusText = ' ⚡ +1 bod'

      document.getElementById('status').innerHTML =
        '✅ Správne vyriešené za ' + timer + ' sekúnd!' + bonusText

      if (document.getElementById('ratingGraph').style.display === 'block') {
        drawRatingGraph()
      }
      if (document.getElementById('achievementsPanel').style.display === 'block') {
        renderAchievements()
      }

    } else {
      dailyScore++
      updateQuestProgress('solve')
      showTheme()
      soundSolved()
      updatePlayerRating(true)
      document.getElementById('status').innerHTML =
        '✅ Správne! (' + dailyScore + '/' + dailyPuzzles.length + ')'

      setTimeout(() => {
        dailyIndex++
        loadDailyPuzzle()
      }, 1200)
    }

    saveAll()
    return
  }

  // AUTOMATICKÝ ŤAH SÚPERA
  const opponentMove = currentPuzzle.moves[currentMoveIndex]
  setTimeout(() => {
    game.move({
      from: opponentMove.substring(0, 2),
      to: opponentMove.substring(2, 4),
      promotion: 'q'
    })
    board.position(game.fen(), true)
    highlightMove(opponentMove.substring(0, 2), opponentMove.substring(2, 4))
    currentMoveIndex++
    updateTurn()
  }, 600)
}

function resetPuzzle() {
  if (puzzleRushMode) return
  game.load(currentPuzzle.fen)
  board.orientation(game.turn() === 'w' ? 'white' : 'black')
  board.position(game.fen(), true)
  hintUsedThisPuzzle = false
  currentMoveIndex = 0
  puzzleSolved = false
  document.getElementById('status').innerHTML = ''
  document.getElementById('refreshBtn').style.display = 'none'
  document.getElementById('solutionBtn').style.display = 'none'
  removeHighlights()
  updateTurn()
  startTimer()
}

function nextPuzzle() {
  if (puzzleRushMode) return
  if (dailyChallengeMode) {
    dailyIndex++
    loadDailyPuzzle()
    return
  }
  if (!puzzleSolved) {
    streak = 0
    updateStreak()
    saveAll()
  }
  puzzleSolved = false
  loadRandomPuzzle()
}

const board = Chessboard('board', {
  draggable: true,
  position: 'start',
  pieceTheme: 'img/chesspieces/wikipedia/{piece}.png',
  moveSpeed: 500,
  snapSpeed: 150,
  snapbackSpeed: 250,
  appearSpeed: 300,
  onDrop: onDrop
})