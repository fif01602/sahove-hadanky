import { state, saveAll } from './state.js'
import { soundAchievement } from './audio.js'
import { showAchievementPopup } from './popup.js'
import { PUZZLE_THEMES } from './puzzle-filters.js'

const TRACKED_THEME_COUNT = Object.keys(PUZZLE_THEMES).filter(t => t !== 'all').length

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

  { id: 'nohint_10',   label: '🧠 Bez pomoci',          desc: '10 puzzle vyriešených bez nápovedy',  check: () => state.noHintSolvesTotal >= 10 },
  { id: 'nohint_50',   label: '🧠 Samostatný riešiteľ', desc: '50 puzzle vyriešených bez nápovedy',  check: () => state.noHintSolvesTotal >= 50 },
  { id: 'nohint_200',  label: '🧠 Šachový mysliteľ',    desc: '200 puzzle vyriešených bez nápovedy', check: () => state.noHintSolvesTotal >= 200 },

  { id: 'bonus_100',   label: '⚡ Zberateľ bodov',     desc: 'Nazbieral si 100 bonusových bodov',  check: () => state.bonusPoints >= 100 },
  { id: 'bonus_500',   label: '⚡ Bonusový expert',    desc: 'Nazbieral si 500 bonusových bodov',  check: () => state.bonusPoints >= 500 },
  { id: 'bonus_1500',  label: '⚡ Bodový magnát',      desc: 'Nazbieral si 1500 bonusových bodov', check: () => state.bonusPoints >= 1500 },

  { id: 'time_1h',     label: '⏱ Hodina za šachovnicou', desc: 'Strávil si celkovo 1 hodinu riešením', check: () => state.totalTime >= 3600 },
  { id: 'time_5h',     label: '⏱ 5 hodín tréningu',      desc: 'Strávil si celkovo 5 hodín riešením',  check: () => state.totalTime >= 18000 },
  { id: 'time_20h',    label: '⏱ 20 hodín skúseností',   desc: 'Strávil si celkovo 20 hodín riešením', check: () => state.totalTime >= 72000 },

  { id: 'favorites_5',  label: '⭐ Zberateľ obľúbených', desc: 'Uložil si 5 obľúbených puzzle',  check: () => state.favoritePuzzles.length >= 5 },
  { id: 'favorites_25', label: '⭐ Kurátor zbierky',     desc: 'Uložil si 25 obľúbených puzzle', check: () => state.favoritePuzzles.length >= 25 },

  { id: 'training_20',  label: '🎯 Cieľavedomý tréner',    desc: 'Vyriešil si 20 puzzle v tréningu na slabé miesta',  check: () => state.trainingTotalSolved >= 20 },
  { id: 'training_100', label: '🎯 Majster slabých miest', desc: 'Vyriešil si 100 puzzle v tréningu na slabé miesta', check: () => state.trainingTotalSolved >= 100 },

  { id: 'theme_explorer', label: '🗺 Prieskumník tém', desc: 'Vyriešil si aspoň 1 puzzle z každej témy', check: () => Object.values(state.themeStats).filter(s => s.solved > 0).length >= TRACKED_THEME_COUNT },

  { id: 'daily_perfect_1',  label: '📅 Bezchybná výzva',  desc: 'Dokončil si dennú výzvu na 100 %',        check: () => state.perfectDailyCount >= 1 },
  { id: 'daily_perfect_10', label: '📅 Perfekcionista',   desc: '10-krát bezchybná denná výzva',           check: () => state.perfectDailyCount >= 10 },

  { id: 'rush_flawless', label: '🛡 Nezraniteľný', desc: 'Dokončil si Puzzle Rush bez straty života', check: () => state.flawlessRushCount >= 1 },

  { id: 'blunder_5',  label: '🕵 Detektív',          desc: '5 správnych odpovedí v rade v Detektívovi blunderov',  check: () => state.blunderBestStreak >= 5 },
  { id: 'blunder_15', label: '🕵 Majster detektív',  desc: '15 správnych odpovedí v rade v Detektívovi blunderov', check: () => state.blunderBestStreak >= 15 },

  { id: 'night_owl',   label: '🦉 Nočná sova',   desc: 'Vyriešil si puzzle medzi polnocou a 4:00',  check: () => state.solvedAtNight },
  { id: 'early_bird',  label: '🐦 Ranné vtáča',  desc: 'Vyriešil si puzzle medzi 5:00 a 7:00',      check: () => state.solvedAtDawn },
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
          <div class="achievement-name">${a.label}</div>
          <div class="achievement-desc">${a.desc}</div>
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
