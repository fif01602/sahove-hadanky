import { state, saveAll } from './state.js'
import { soundAchievement } from './audio.js'
import { showAchievementPopup } from './popup.js'

export const ACHIEVEMENTS = [
  { id: 'solved_10',   label: '🧩 Začiatočník',    desc: 'Vyriešil si 10 puzzle',    check: () => state.solvedPuzzleIds.length >= 10 },
  { id: 'solved_50',   label: '🧩 Nadšenec',       desc: 'Vyriešil si 50 puzzle',    check: () => state.solvedPuzzleIds.length >= 50 },
  { id: 'solved_100',  label: '🧩 Veterán',         desc: 'Vyriešil si 100 puzzle',   check: () => state.solvedPuzzleIds.length >= 100 },
  { id: 'solved_500',  label: '🧩 Majster',         desc: 'Vyriešil si 500 puzzle',   check: () => state.solvedPuzzleIds.length >= 500 },
  { id: 'solved_1000', label: '🧩 Legenda',         desc: 'Vyriešil si 1000 puzzle',  check: () => state.solvedPuzzleIds.length >= 1000 },
  { id: 'streak_5',    label: '🔥 Horúca séria',    desc: 'Streak 5 v rade',          check: () => state.bestStreak >= 5 },
  { id: 'streak_10',   label: '🔥 Neuhasiteľný',    desc: 'Streak 10 v rade',         check: () => state.bestStreak >= 10 },
  { id: 'streak_25',   label: '🔥 Neporaziteľný',   desc: 'Streak 25 v rade',         check: () => state.bestStreak >= 25 },
  { id: 'streak_50',   label: '🔥 Šachový boh',     desc: 'Streak 50 v rade',         check: () => state.bestStreak >= 50 },
  { id: 'rating_1200', label: '⭐ Pokročilý',        desc: 'Dosiahol si rating 1200',  check: () => state.playerRating >= 1200 },
  { id: 'rating_1500', label: '⭐ Expert',           desc: 'Dosiahol si rating 1500',  check: () => state.playerRating >= 1500 },
  { id: 'rating_2000', label: '⭐ Veľmajster',       desc: 'Dosiahol si rating 2000',  check: () => state.playerRating >= 2000 },
  { id: 'rating_2500', label: '⭐ Šachový génius',   desc: 'Dosiahol si rating 2500',  check: () => state.playerRating >= 2500 },
  { id: 'daily_7',     label: '📅 Týždenný bojovník',  desc: '7 dní dennej výzvy v rade',   check: () => state.dailyStreak >= 7 },
  { id: 'daily_14',    label: '📅 Dvojtýždenník',      desc: '14 dní dennej výzvy v rade',  check: () => state.dailyStreak >= 14 },
  { id: 'daily_30',    label: '📅 Mesačný šampión',    desc: '30 dní dennej výzvy v rade',  check: () => state.dailyStreak >= 30 },
  { id: 'daily_50',    label: '📅 Neúnavný hráč',      desc: '50 dní dennej výzvy v rade',  check: () => state.dailyStreak >= 50 },
  { id: 'daily_75',    label: '📅 Šachový maratónec',  desc: '75 dní dennej výzvy v rade',  check: () => state.dailyStreak >= 75 },
  { id: 'daily_100',   label: '📅 Stodenný rytier',    desc: '100 dní dennej výzvy v rade', check: () => state.dailyStreak >= 100 },
  { id: 'daily_150',   label: '📅 Polročný šampión',   desc: '150 dní dennej výzvy v rade', check: () => state.dailyStreak >= 150 },
  { id: 'daily_200',   label: '📅 Šachový asket',      desc: '200 dní dennej výzvy v rade', check: () => state.dailyStreak >= 200 },
  { id: 'daily_250',   label: '📅 Šachový mních',      desc: '250 dní dennej výzvy v rade', check: () => state.dailyStreak >= 250 },
  { id: 'daily_300',   label: '📅 Šachový guru',       desc: '300 dní dennej výzvy v rade', check: () => state.dailyStreak >= 300 },
  { id: 'daily_365',   label: '📅 Ročný majster',      desc: '365 dní dennej výzvy v rade', check: () => state.dailyStreak >= 365 },
  { id: 'rush_10',     label: '⚡ Rush Začiatočník',   desc: 'Vyriešil si 10 puzzle v Rush', check: () => state.rushBestScore >= 10 },
  { id: 'rush_20',     label: '⚡ Rush Expert',        desc: 'Vyriešil si 20 puzzle v Rush', check: () => state.rushBestScore >= 20 },
  { id: 'rush_30',     label: '⚡ Rush Majster',       desc: 'Vyriešil si 30 puzzle v Rush', check: () => state.rushBestScore >= 30 },
]

export function checkAchievements() {
  ACHIEVEMENTS.forEach(a => {
    if (!state.unlockedAchievements.includes(a.id) && a.check()) {
      state.unlockedAchievements.push(a.id)
      soundAchievement()
      showAchievementPopup(a)
      saveAll()
    }
  })
  renderAchievements()
}

export function renderAchievements() {
  const el = document.getElementById('achievementsList')
  if (!el) return

  const header = document.getElementById('achievementsHeader')
  if (header) {
    header.innerHTML = '🏅 Achievementy (' + state.unlockedAchievements.length + ' / ' + ACHIEVEMENTS.length + ')'
  }

  el.innerHTML = ACHIEVEMENTS.map(a => {
    const unlocked = state.unlockedAchievements.includes(a.id)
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

export function toggleAchievements() {
  const el = document.getElementById('achievementsPanel')
  if (el.style.display === 'none' || el.style.display === '') {
    el.style.display = 'block'
    renderAchievements()
  } else {
    el.style.display = 'none'
  }
}
