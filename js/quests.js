import { state, saveAll } from './state.js'
import { seededRandom, getTodaySeed, getTodayString, getYesterdayString, getWeekStartString } from './utils.js'
import { soundAchievement } from './audio.js'
import { showAchievementPopup } from './popup.js'
import { addCoins } from './coins.js'
import { checkAchievements } from './achievements.js'
import { trackEventTask } from './masters-event.js'
import { renderMonthly } from './monthly.js'

const DAILY_QUEST_POOL = [
  { id: 'd_solve3',   label: '🧩 Vyrieš 3 puzzle',                       type: 'solve',           target: 3,  reward: 5, difficulty: 'easy' },
  { id: 'd_solve6',   label: '🧩 Vyrieš 6 puzzle',                       type: 'solve',           target: 6,  reward: 10, difficulty: 'hard' },
  { id: 'd_nohint3',  label: '🎯 Vyrieš 3 puzzle bez nápovedy',          type: 'solve_no_hint',   target: 3,  reward: 8, difficulty: 'hard' },
  { id: 'd_fast2',    label: '⚡ Vyrieš 2 puzzle pod 15 sekúnd',         type: 'solve_fast',      target: 2,  reward: 8, difficulty: 'hard' },
  { id: 'd_mate2',    label: '💀 Vyrieš 2 matové puzzle',                type: 'solve_theme_mate',target: 2,  reward: 6, difficulty: 'easy' },
  { id: 'd_streak3',  label: '🔥 Dosiahni streak 3',                     type: 'streak_reach',    target: 3,  reward: 6, difficulty: 'easy' },
  { id: 'd_rush5',    label: '⚡ Vyrieš 5 puzzle v Puzzle Rush',         type: 'rush_solve',      target: 5,  reward: 8, difficulty: 'hard' },
]

const WEEKLY_QUEST_POOL = [
  { id: 'w_solve20',  label: '🧩 Vyrieš 20 puzzle',                      type: 'solve',           target: 20, reward: 25, difficulty: 'easy' },
  { id: 'w_solve40',  label: '🧩 Vyrieš 40 puzzle',                      type: 'solve',           target: 40, reward: 45, difficulty: 'hard' },
  { id: 'w_nohint10', label: '🎯 Vyrieš 10 puzzle bez nápovedy',         type: 'solve_no_hint',   target: 10, reward: 30, difficulty: 'hard' },
  { id: 'w_streak10', label: '🔥 Dosiahni streak 10',                    type: 'streak_reach',    target: 10, reward: 25, difficulty: 'easy' },
  { id: 'w_daily5',   label: '📅 Splň dennú výzvu 5-krát',               type: 'daily_completed', target: 5,  reward: 30, difficulty: 'hard' },
  { id: 'w_rush15',   label: '⚡ Vyrieš 15 puzzle v Puzzle Rush',        type: 'rush_solve',      target: 15, reward: 25, difficulty: 'easy' },
]

// Mince za splnený quest podľa obtiažnosti (rovnako pre denné aj týždenné).
const QUEST_COINS = { easy: 3, hard: 5 }

// Obtiažnosť sa berie z poolu podľa id, aby fungovala aj pre questy
// uložené v localStorage ešte pred zavedením mincí.
function questDifficulty(q) {
  const def = [...DAILY_QUEST_POOL, ...WEEKLY_QUEST_POOL].find(p => p.id === q.id)
  return (def && def.difficulty) || 'easy'
}

function questCoins(q) {
  return QUEST_COINS[questDifficulty(q)]
}

function pickQuests(pool, seed, count) {
  const rng = seededRandom(seed)
  const shuffled = [...pool].sort(() => rng() - 0.5)
  return shuffled.slice(0, count).map(q => ({ ...q, progress: 0, completed: false }))
}

export function initQuests() {
  const today = getTodayString()
  if (state.dailyQuestDate !== today) {
    state.dailyQuestDate = today
    state.dailyQuests = pickQuests(DAILY_QUEST_POOL, getTodaySeed() + 1, 3)
  }

  const weekStart = getWeekStartString()
  if (state.weeklyQuestWeekStart !== weekStart) {
    state.weeklyQuestWeekStart = weekStart
    const weekSeed = parseInt(weekStart.replace(/-/g, ''))
    state.weeklyQuests = pickQuests(WEEKLY_QUEST_POOL, weekSeed, 3)
  }

  saveAll()
  renderQuests()
}

function completeQuest(q) {
  q.completed = true
  state.bonusPoints += q.reward
  state.bonusEarnedTotal += q.reward
  document.getElementById('bonusPoints').innerHTML = '⚡ Bonus: ' + state.bonusPoints
  const coins = questCoins(q)
  addCoins(coins)
  state.questsCompletedTotal++
  if (questDifficulty(q) === 'hard') state.hardQuestsCompletedTotal++
  soundAchievement()
  showAchievementPopup({ title: '🎯 Quest splnený!', label: q.label, desc: '+' + coins + ' 🪙, +' + q.reward + ' ⚡' })
  if (state.dailyQuests.includes(q)) checkPerfectDay()
  checkAchievements()
}

// Perfektný deň = splnené všetky denné questy. Dni po sebe tvoria sériu.
function checkPerfectDay() {
  if (!state.dailyQuests.every(q => q.completed)) return
  const today = getTodayString()
  if (state.lastPerfectDayDate === today) return
  state.perfectDayStreak = state.lastPerfectDayDate === getYesterdayString() ? state.perfectDayStreak + 1 : 1
  state.lastPerfectDayDate = today
  state.bestPerfectDayStreak = Math.max(state.bestPerfectDayStreak, state.perfectDayStreak)
  showAchievementPopup({
    title: '🌟 Perfektný deň!',
    label: '🌟 Všetky denné questy splnené',
    desc: 'Séria perfektných dní: ' + state.perfectDayStreak
  })
}

export function updateQuestProgress(type, amount = 1) {
  trackEventTask(type, amount) // týždenné úlohy eventu Majstri šachu
  ;[state.dailyQuests, state.weeklyQuests].forEach(list => {
    list.forEach(q => {
      if (q.type !== type || q.completed) return
      q.progress = Math.min(q.target, q.progress + amount)
      if (q.progress >= q.target) completeQuest(q)
    })
  })
  saveAll()
  renderQuests()
}

export function updateQuestStreak(currentStreak) {
  ;[state.dailyQuests, state.weeklyQuests].forEach(list => {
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
  const difficulty = questDifficulty(q)
  return `
    <div class="quest-item ${q.completed ? 'quest-done' : ''}">
      <div class="quest-top">
        <span class="quest-label">${q.completed ? '✅' : '⬜'} ${q.label}</span>
        <span class="quest-reward">
          <span class="quest-difficulty quest-${difficulty}">${difficulty === 'hard' ? 'Ťažký' : 'Ľahký'}</span>
          +${questCoins(q)}🪙 +${q.reward}⚡
        </span>
      </div>
      <div class="quest-track"><div class="quest-bar" style="width:${percent}%"></div></div>
      <div class="quest-progress">${q.progress} / ${q.target}</div>
    </div>
  `
}

export function renderQuests() {
  const dailyEl = document.getElementById('dailyQuestsList')
  const weeklyEl = document.getElementById('weeklyQuestsList')
  if (!dailyEl || !weeklyEl) return
  dailyEl.innerHTML = state.dailyQuests.map(questItemHtml).join('')
  weeklyEl.innerHTML = state.weeklyQuests.map(questItemHtml).join('')
  renderMonthly()
}

export function toggleQuests() {
  const el = document.getElementById('questsPanel')
  if (el.style.display === 'none' || el.style.display === '') {
    el.style.display = 'block'
    renderQuests()
  } else {
    el.style.display = 'none'
  }
}
