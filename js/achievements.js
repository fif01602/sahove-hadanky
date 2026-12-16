import { state, saveAll } from './state.js'
import { soundAchievement } from './audio.js'
import { showAchievementPopup } from './popup.js'
import { PUZZLE_THEMES } from './puzzle-filters.js'
import { addDiamonds } from './coins.js'
import { MASTERS } from './masters-data.js'
import { ACADEMY } from './academy-data.js'
import { ALL_CARDS, CARD_SETS } from './album-data.js'

// 🎓 Šachová akadémia — pomocné počty pre achievementy
const AC_LESSONS = ACADEMY.flatMap(c => c.lessons)
const acDone = () => AC_LESSONS.filter(l => state.academyStars[l.id] > 0).length
const acThree = () => AC_LESSONS.filter(l => state.academyStars[l.id] === 3).length
const acExam = id => !!state.academyExams[id]
// skúška kapitoly → titul (úroveň achievementu rastie s obtiažnosťou kapitoly)
const AC_EXAM_TITLES = {
  c1: ['Strojca matov', 1], c2: ['Zberateľ figúr', 1], c3: ['Pán vidličiek', 2],
  c4: ['Majster väzieb', 2], c5: ['Majster prekvapení', 3], c6: ['Znalec matov', 3],
  c7: ['Taktik', 4], c8: ['Kombinátor', 4], c9: ['Koncovkár', 4],
}
import { RIVALS } from './rivals.js'
import { SECRET_HASHES } from './promo.js'

const TRACKED_THEME_COUNT = Object.keys(PUZZLE_THEMES).filter(t => t !== 'all').length

// Úroveň achievementu podľa toho, aké ťažké je ho získať (1 = najľahšie).
// Podľa nej sa bude určovať odmena v diamantoch.
export const ACHIEVEMENT_LEVELS = {
  1: { name: 'Bronz',    icon: '🥉', diamonds: 1 },
  2: { name: 'Striebro', icon: '🥈', diamonds: 2 },
  3: { name: 'Zlato',    icon: '🥇', diamonds: 3 },
  4: { name: 'Platina',  icon: '💠', diamonds: 5 },
  5: { name: 'Legenda',  icon: '👑', diamonds: 10 },
}

function levelBadgeHtml(level) {
  const l = ACHIEVEMENT_LEVELS[level]
  return `<span class="achievement-level level-${level}">${l.icon} ${l.name}</span>` +
    `<span class="achievement-reward">+${l.diamonds} 💎</span>`
}

// Jednorazovo pripíše diamanty za achievementy odomknuté ešte pred zavedením
// diamantov. Príznak v localStorage zaručí, že sa to nestane dvakrát.
function backfillAchievementDiamonds() {
  if (localStorage.getItem('diamondsBackfilled') === 'true') return
  const unlocked = ACHIEVEMENTS.filter(a => state.unlockedAchievements.includes(a.id))
  const total = unlocked.reduce((sum, a) => sum + ACHIEVEMENT_LEVELS[a.level].diamonds, 0)
  localStorage.setItem('diamondsBackfilled', 'true')
  if (total === 0) return
  addDiamonds(total)
  showAchievementPopup({
    label: '💎 Diamanty za achievementy',
    desc: '+' + total + ' 💎 za ' + unlocked.length + ' už odomknutých achievementov'
  })
}

// Achievementy s poľom `title` odomykajú aj titul, ktorý sa dá nosiť pod menom (profil).
// Exploring Masters: pre každého majstra achievement „⭐⭐⭐ vo všetkých jeho partiách“
// s titulom (napr. „Kasparovov žiak“) — vytvára sa automaticky z masters-data.js.
const MASTER_ACHIEVEMENTS = MASTERS.map(m => ({
  id: 'masters_' + m.id + '_3stars',
  label: m.icon + ' ' + m.pupilTitle,
  desc: 'Získal si ⭐⭐⭐ vo všetkých partiách: ' + m.name,
  title: m.pupilTitle,
  level: 5,
  check: () => m.games.every(g => state.mastersProgress[g.id] && state.mastersProgress[g.id].stars === 3),
}))

export const ACHIEVEMENTS = [
  { id: 'solved_10',   label: '🧩 Začiatočník',    desc: 'Vyriešil si 10 puzzle',    title: 'Začiatočník', level: 1, check: () => state.solvedPuzzleIds.length >= 10 },
  { id: 'solved_50',   label: '🧩 Nadšenec',       desc: 'Vyriešil si 50 puzzle',    level: 2, check: () => state.solvedPuzzleIds.length >= 50 },
  { id: 'solved_100',  label: '🧩 Veterán',         desc: 'Vyriešil si 100 puzzle',   title: 'Veterán', level: 3, check: () => state.solvedPuzzleIds.length >= 100 },
  { id: 'solved_500',  label: '🧩 Majster',         desc: 'Vyriešil si 500 puzzle',   title: 'Majster úloh', level: 4, check: () => state.solvedPuzzleIds.length >= 500 },
  { id: 'solved_1000', label: '🧩 Legenda',         desc: 'Vyriešil si 1000 puzzle',  title: 'Legenda', level: 5, check: () => state.solvedPuzzleIds.length >= 1000 },
  { id: 'streak_5',    label: '🔥 Horúca séria',    desc: 'Streak 5 v rade',          level: 1, check: () => state.bestStreak >= 5 },
  { id: 'streak_10',   label: '🔥 Neuhasiteľný',    desc: 'Streak 10 v rade',         level: 2, check: () => state.bestStreak >= 10 },
  { id: 'streak_25',   label: '🔥 Neporaziteľný',   desc: 'Streak 25 v rade',         title: 'Neporaziteľný', level: 3, check: () => state.bestStreak >= 25 },
  { id: 'streak_50',   label: '🔥 Šachový boh',     desc: 'Streak 50 v rade',         level: 4, check: () => state.bestStreak >= 50 },
  { id: 'rating_1200', label: '⭐ Pokročilý',        desc: 'Dosiahol si rating 1200',  level: 1, check: () => state.playerRating >= 1200 },
  { id: 'rating_1500', label: '⭐ Expert',           desc: 'Dosiahol si rating 1500',  title: 'Expert', level: 2, check: () => state.playerRating >= 1500 },
  { id: 'rating_2000', label: '⭐ Veľmajster',       desc: 'Dosiahol si rating 2000',  title: 'Veľmajster', level: 4, check: () => state.playerRating >= 2000 },
  { id: 'rating_2500', label: '⭐ Šachový génius',   desc: 'Dosiahol si rating 2500',  title: 'Šachový génius', level: 5, check: () => state.playerRating >= 2500 },
  { id: 'daily_7',     label: '📅 Týždenný bojovník',  desc: '7 dní dennej výzvy v rade',   level: 1, check: () => state.dailyStreak >= 7 },
  { id: 'daily_14',    label: '📅 Dvojtýždenník',      desc: '14 dní dennej výzvy v rade',  level: 1, check: () => state.dailyStreak >= 14 },
  { id: 'daily_30',    label: '📅 Mesačný šampión',    desc: '30 dní dennej výzvy v rade',  title: 'Mesačný šampión', level: 2, check: () => state.dailyStreak >= 30 },
  { id: 'daily_50',    label: '📅 Neúnavný hráč',      desc: '50 dní dennej výzvy v rade',  level: 2, check: () => state.dailyStreak >= 50 },
  { id: 'daily_75',    label: '📅 Šachový maratónec',  desc: '75 dní dennej výzvy v rade',  level: 3, check: () => state.dailyStreak >= 75 },
  { id: 'daily_100',   label: '📅 Stodenný rytier',    desc: '100 dní dennej výzvy v rade', level: 3, check: () => state.dailyStreak >= 100 },
  { id: 'daily_150',   label: '📅 Polročný šampión',   desc: '150 dní dennej výzvy v rade', level: 4, check: () => state.dailyStreak >= 150 },
  { id: 'daily_200',   label: '📅 Šachový asket',      desc: '200 dní dennej výzvy v rade', level: 4, check: () => state.dailyStreak >= 200 },
  { id: 'daily_250',   label: '📅 Šachový mních',      desc: '250 dní dennej výzvy v rade', level: 5, check: () => state.dailyStreak >= 250 },
  { id: 'daily_300',   label: '📅 Šachový guru',       desc: '300 dní dennej výzvy v rade', level: 5, check: () => state.dailyStreak >= 300 },
  { id: 'daily_365',   label: '📅 Ročný majster',      desc: '365 dní dennej výzvy v rade', title: 'Ročný majster', level: 5, check: () => state.dailyStreak >= 365 },
  { id: 'rush_10',     label: '⚡ Rush Začiatočník',   desc: 'Vyriešil si 10 puzzle v Rush', level: 1, check: () => state.rushBestScore >= 10 },
  { id: 'rush_20',     label: '⚡ Rush Expert',        desc: 'Vyriešil si 20 puzzle v Rush', level: 2, check: () => state.rushBestScore >= 20 },
  { id: 'rush_30',     label: '⚡ Rush Majster',       desc: 'Vyriešil si 30 puzzle v Rush', title: 'Rush majster', level: 3, check: () => state.rushBestScore >= 30 },

  { id: 'nohint_10',   label: '🧠 Bez pomoci',          desc: '10 puzzle vyriešených bez nápovedy',  level: 1, check: () => state.noHintSolvesTotal >= 10 },
  { id: 'nohint_50',   label: '🧠 Samostatný riešiteľ', desc: '50 puzzle vyriešených bez nápovedy',  level: 2, check: () => state.noHintSolvesTotal >= 50 },
  { id: 'nohint_200',  label: '🧠 Šachový mysliteľ',    desc: '200 puzzle vyriešených bez nápovedy', title: 'Šachový mysliteľ', level: 3, check: () => state.noHintSolvesTotal >= 200 },

  { id: 'bonus_100',   label: '⚡ Zberateľ bodov',     desc: 'Nazbieral si 100 bonusových bodov',  level: 1, check: () => state.bonusEarnedTotal >= 100 },
  { id: 'bonus_500',   label: '⚡ Bonusový expert',    desc: 'Nazbieral si 500 bonusových bodov',  level: 2, check: () => state.bonusEarnedTotal >= 500 },
  { id: 'bonus_1500',  label: '⚡ Bodový magnát',      desc: 'Nazbieral si 1500 bonusových bodov', level: 3, check: () => state.bonusEarnedTotal >= 1500 },

  { id: 'time_1h',     label: '⏱ Hodina za šachovnicou', desc: 'Strávil si celkovo 1 hodinu riešením', level: 1, check: () => state.totalTime >= 3600 },
  { id: 'time_5h',     label: '⏱ 5 hodín tréningu',      desc: 'Strávil si celkovo 5 hodín riešením',  level: 2, check: () => state.totalTime >= 18000 },
  { id: 'time_20h',    label: '⏱ 20 hodín skúseností',   desc: 'Strávil si celkovo 20 hodín riešením', level: 3, check: () => state.totalTime >= 72000 },

  { id: 'favorites_5',  label: '⭐ Zberateľ obľúbených', desc: 'Uložil si 5 obľúbených puzzle',  level: 1, check: () => state.favoritePuzzles.length >= 5 },
  { id: 'favorites_25', label: '⭐ Kurátor zbierky',     desc: 'Uložil si 25 obľúbených puzzle', level: 2, check: () => state.favoritePuzzles.length >= 25 },

  { id: 'training_20',  label: '🎯 Cieľavedomý tréner',    desc: 'Vyriešil si 20 puzzle v tréningu na slabé miesta',  level: 1, check: () => state.trainingTotalSolved >= 20 },
  { id: 'training_100', label: '🎯 Majster slabých miest', desc: 'Vyriešil si 100 puzzle v tréningu na slabé miesta', level: 3, check: () => state.trainingTotalSolved >= 100 },

  { id: 'theme_explorer', label: '🗺 Prieskumník tém', desc: 'Vyriešil si aspoň 1 puzzle z každej témy', title: 'Prieskumník', level: 2, check: () => Object.values(state.themeStats).filter(s => s.solved > 0).length >= TRACKED_THEME_COUNT },

  { id: 'daily_perfect_1',  label: '📅 Bezchybná výzva',  desc: 'Dennú výzvu si dokončil bez jedinej chyby', level: 2, check: () => state.perfectDailyCount >= 1 },
  { id: 'daily_perfect_10', label: '📅 Perfekcionista',   desc: '10-krát denná výzva bez jedinej chyby',    level: 4, check: () => state.perfectDailyCount >= 10 },

  { id: 'rush_flawless', label: '🛡 Nezraniteľný', desc: 'Dokončil si Puzzle Rush bez straty života', level: 3, check: () => state.flawlessRushCount >= 1 },
  { id: 'survival_10', label: '🛡 Prežil som', desc: 'V režime Prežitie si vyriešil 10 puzzle', level: 1, check: () => state.survivalBestScore >= 10 },
  { id: 'survival_25', label: '🛡 Húževnatý', desc: 'V režime Prežitie si vyriešil 25 puzzle', level: 3, check: () => state.survivalBestScore >= 25 },
  { id: 'survival_50', label: '🛡 Nezlomný', desc: 'V režime Prežitie si vyriešil 50 puzzle', title: 'Nezlomný', level: 5, check: () => state.survivalBestScore >= 50 },

  { id: 'blunder_5',  label: '🕵 Detektív',          desc: '5 správnych odpovedí v rade v Detektívovi blunderov',  level: 1, check: () => state.blunderBestStreak >= 5 },
  { id: 'blunder_15', label: '🕵 Majster detektív',  desc: '15 správnych odpovedí v rade v Detektívovi blunderov', title: 'Detektív', level: 3, check: () => state.blunderBestStreak >= 15 },

  // hra proti počítaču (rátajú sa výhry od zavedenia týchto achievementov)
  { id: 'ai_win_easy', label: '🤖 Prvá výhra', desc: 'Porazil si ľahký počítač', level: 1, check: () => state.aiWinsByDifficulty[1] >= 1 },
  { id: 'ai_win_medium', label: '🤖 Stredná trieda', desc: 'Porazil si stredný počítač', level: 2, check: () => state.aiWinsByDifficulty[2] >= 1 },
  { id: 'ai_win_hard', label: '🤖 Premožiteľ strojov', desc: 'Porazil si ťažký počítač', title: 'Premožiteľ strojov', level: 3, check: () => state.aiWinsByDifficulty[3] >= 1 },
  { id: 'ai_win_hard_10', label: '🤖 Kráľ strojov', desc: 'Porazil si ťažký počítač 10-krát', title: 'Kráľ strojov', level: 5, check: () => state.aiWinsByDifficulty[3] >= 10 },
  { id: 'rival_1', label: '🐣 Prvý súper', desc: 'Porazil si Pepka', level: 1, check: () => (state.rivalsBeaten.pepko || 0) >= 1 },
  { id: 'rival_4', label: '🧙 Polovica cesty', desc: 'Porazil si Deda Jozefa', level: 2, check: () => (state.rivalsBeaten.jozef || 0) >= 1 },
  { id: 'rival_robo', label: '🤖 Silnejší ako stroj', desc: 'Porazil si Robo X', title: 'Premožiteľ Roba', level: 4, check: () => (state.rivalsBeaten.robo || 0) >= 1 },
  { id: 'rival_all', label: '👑 Kráľ súperov', desc: 'Porazil si všetkých súperov vrátane Veľmajstra Kráľa', title: 'Lovec súperov', level: 5, check: () => RIVALS.every(r => (state.rivalsBeaten[r.id] || 0) >= 1) },
  { id: 'duel_1', label: '⚔️ Prvý duel', desc: 'Odohral si Blitz duel', level: 1, check: () => state.duelsPlayed >= 1 },
  { id: 'duel_win_1', label: '🤺 Víťaz duelu', desc: 'Vyhral si výzvu na Blitz duel', level: 2, check: () => state.duelWins >= 1 },
  { id: 'duel_win_10', label: '🤺 Duelant', desc: 'Vyhral si 10 výziev na Blitz duel', title: 'Duelant', level: 4, check: () => state.duelWins >= 10 },
  { id: 'duel_perfect', label: '⚡ Bleskový perfekcionista', desc: 'Vyriešil si v Blitz dueli všetkých 10 úloh', level: 3, check: () => state.duelPerfect >= 1 },
  { id: 'tourney_1', label: '🏆 Prvý turnaj', desc: 'Odohral si Týždenný turnaj', level: 1, check: () => state.tourneysPlayed >= 1 },
  { id: 'tourney_5', label: '🏆 Turnajový hráč', desc: 'Odohral si 5 Týždenných turnajov', level: 2, check: () => state.tourneysPlayed >= 5 },
  { id: 'tourney_10', label: '🏆 Turnajový bojovník', desc: 'Odohral si 10 Týždenných turnajov', title: 'Turnajový bojovník', level: 4, check: () => state.tourneysPlayed >= 10 },
  { id: 'tourney_40', label: '⭐ Turnajová hviezda', desc: 'Získal si v Týždennom turnaji aspoň 40 bodov', level: 3, check: () => state.tourneyBest >= 40 },
  { id: 'tourney_perfect', label: '💯 Dokonalý turnaj', desc: 'Vyriešil si v Týždennom turnaji všetkých 20 úloh', level: 5, check: () => state.tourneyPerfect >= 1 },
  { id: 'album_1', label: '🃏 Prvá karta', desc: 'Získal si prvú kartu do Albumu kariet', level: 1, check: () => Object.keys(state.albumCards).length >= 1 },
  { id: 'album_half', label: '🃏 Polovica albumu', desc: 'Máš polovicu všetkých kariet v Albume', level: 2, check: () => ALL_CARDS.filter(c => state.albumCards[c.id]).length >= ALL_CARDS.length / 2 },
  { id: 'album_set', label: '📚 Prvá sada', desc: 'Dokončil si celú sadu kariet', level: 3, check: () => state.albumSetsDone.length >= 1 },
  { id: 'album_legend', label: '🟨 Legendárny úlovok', desc: 'Získal si legendárnu kartu', level: 3, check: () => ALL_CARDS.some(c => c.rarity === 'legendary' && state.albumCards[c.id]) },
  { id: 'album_full', label: '👑 Zberateľ', desc: 'Zozbieral si všetky karty v Albume', title: 'Zberateľ', level: 5, check: () => state.albumSetsDone.length === CARD_SETS.length },
  { id: 'secret_codes', label: '🔍 Detektív kódov', desc: 'Našiel si všetky skryté kódy v appke', title: 'Detektív kódov', level: 4, check: () => SECRET_HASHES.every(h => state.redeemedCodes.includes(h)) },
  { id: 'ai_win_black', label: '⚫ Za čiernych', desc: 'Porazil si počítač, keď si hral za čiernych', level: 2, check: () => state.aiWinsAsBlack >= 1 },

  // mince a diamanty (celkovo zarobené, míňanie v obchode ich nezníži)
  { id: 'coins_100', label: '🪙 Prvá stovka', desc: 'Celkovo si zarobil 100 mincí', level: 1, check: () => state.coinsEarnedTotal >= 100 },
  { id: 'coins_1000', label: '🪙 Pokladník', desc: 'Celkovo si zarobil 1000 mincí', title: 'Pokladník', level: 3, check: () => state.coinsEarnedTotal >= 1000 },
  { id: 'diamonds_50', label: '💎 Zberateľ diamantov', desc: 'Celkovo si zarobil 50 diamantov', level: 2, check: () => state.diamondsEarnedTotal >= 50 },

  // questy
  { id: 'quests_10', label: '🎯 Plniteľ úloh', desc: 'Splnil si 10 questov', level: 1, check: () => state.questsCompletedTotal >= 10 },
  { id: 'quests_hard_10', label: '🎯 Ťažký kaliber', desc: 'Splnil si 10 ťažkých questov', level: 3, check: () => state.hardQuestsCompletedTotal >= 10 },
  { id: 'perfect_day_1', label: '🌟 Perfektný deň', desc: 'Splnil si všetky denné questy v jeden deň', level: 1, check: () => state.bestPerfectDayStreak >= 1 },
  { id: 'perfect_day_3', label: '🌟 Perfektné 3 dni', desc: 'Všetky denné questy 3 dni po sebe', level: 2, check: () => state.bestPerfectDayStreak >= 3 },
  { id: 'perfect_day_7', label: '🌟 Perfektný týždeň', desc: 'Všetky denné questy 7 dní po sebe', level: 2, check: () => state.bestPerfectDayStreak >= 7 },
  { id: 'perfect_day_14', label: '🌟 Perfektné dva týždne', desc: 'Všetky denné questy 14 dní po sebe', level: 3, check: () => state.bestPerfectDayStreak >= 14 },
  { id: 'perfect_day_30', label: '🌟 Perfektný mesiac', desc: 'Všetky denné questy 30 dní po sebe', title: 'Perfekcionista', level: 3, check: () => state.bestPerfectDayStreak >= 30 },
  { id: 'perfect_day_50', label: '🌟 Perfektných 50 dní', desc: 'Všetky denné questy 50 dní po sebe', level: 4, check: () => state.bestPerfectDayStreak >= 50 },
  { id: 'perfect_day_75', label: '🌟 Perfektných 75 dní', desc: 'Všetky denné questy 75 dní po sebe', level: 4, check: () => state.bestPerfectDayStreak >= 75 },
  { id: 'perfect_day_100', label: '🌟 Perfektná stovka', desc: 'Všetky denné questy 100 dní po sebe', level: 4, check: () => state.bestPerfectDayStreak >= 100 },
  { id: 'perfect_day_150', label: '🌟 Perfektných 150 dní', desc: 'Všetky denné questy 150 dní po sebe', level: 5, check: () => state.bestPerfectDayStreak >= 150 },
  { id: 'perfect_day_200', label: '🌟 Perfektných 200 dní', desc: 'Všetky denné questy 200 dní po sebe', level: 5, check: () => state.bestPerfectDayStreak >= 200 },
  { id: 'perfect_day_250', label: '🌟 Perfektných 250 dní', desc: 'Všetky denné questy 250 dní po sebe', level: 5, check: () => state.bestPerfectDayStreak >= 250 },
  { id: 'perfect_day_300', label: '🌟 Perfektných 300 dní', desc: 'Všetky denné questy 300 dní po sebe', level: 5, check: () => state.bestPerfectDayStreak >= 300 },
  { id: 'perfect_day_365', label: '🌟 Perfektný rok', desc: 'Všetky denné questy 365 dní po sebe', level: 5, check: () => state.bestPerfectDayStreak >= 365 },

  // séria dní (aspoň 1 puzzle denne bez nápovedy/riešenia)
  { id: 'day_streak_3', label: '🔥 Rozohriatie', desc: 'Séria 3 dní v rade (aspoň 1 puzzle denne)', level: 1, check: () => state.bestDayStreak >= 3 },
  { id: 'day_streak_7', label: '🔥 Týždeň v ohni', desc: 'Séria 7 dní v rade (aspoň 1 puzzle denne)', level: 1, check: () => state.bestDayStreak >= 7 },
  { id: 'day_streak_14', label: '🔥 Dva týždne v ohni', desc: 'Séria 14 dní v rade (aspoň 1 puzzle denne)', level: 2, check: () => state.bestDayStreak >= 14 },
  { id: 'day_streak_30', label: '🔥 Mesiac v ohni', desc: 'Séria 30 dní v rade (aspoň 1 puzzle denne)', title: 'Mesiac v ohni', level: 2, check: () => state.bestDayStreak >= 30 },
  { id: 'day_streak_50', label: '🔥 Päťdesiatka', desc: 'Séria 50 dní v rade (aspoň 1 puzzle denne)', level: 3, check: () => state.bestDayStreak >= 50 },
  { id: 'day_streak_75', label: '🔥 Neochvejný', desc: 'Séria 75 dní v rade (aspoň 1 puzzle denne)', level: 3, check: () => state.bestDayStreak >= 75 },
  { id: 'day_streak_100', label: '🔥 Stovka v ohni', desc: 'Séria 100 dní v rade (aspoň 1 puzzle denne)', level: 4, check: () => state.bestDayStreak >= 100 },
  { id: 'day_streak_150', label: '🔥 Nezastaviteľný', desc: 'Séria 150 dní v rade (aspoň 1 puzzle denne)', level: 4, check: () => state.bestDayStreak >= 150 },
  { id: 'day_streak_200', label: '🔥 Dvesto dní v ohni', desc: 'Séria 200 dní v rade (aspoň 1 puzzle denne)', level: 5, check: () => state.bestDayStreak >= 200 },
  { id: 'day_streak_250', label: '🔥 Večný plameň', desc: 'Séria 250 dní v rade (aspoň 1 puzzle denne)', level: 5, check: () => state.bestDayStreak >= 250 },
  { id: 'day_streak_300', label: '🔥 Tristo dní v ohni', desc: 'Séria 300 dní v rade (aspoň 1 puzzle denne)', level: 5, check: () => state.bestDayStreak >= 300 },
  { id: 'day_streak_365', label: '🔥 Rok v ohni', desc: 'Séria 365 dní v rade (aspoň 1 puzzle denne)', title: 'Rok v ohni', level: 5, check: () => state.bestDayStreak >= 365 },

  // výkony pri puzzle
  { id: 'fast_5s', label: '⚡ Blesk', desc: 'Vyriešil si puzzle do 5 sekúnd', level: 2, check: () => state.solvedUnder5s },
  { id: 'beat_rating_400', label: '🧗 Nad svoje sily', desc: 'Vyriešil si puzzle s ratingom aspoň o 400 vyšším, ako je tvoj', level: 3, check: () => state.solvedAbove400 },
  { id: 'solve_2500', label: '🏔 Vrchol', desc: 'Vyriešil si puzzle s ratingom 2500+', level: 4, check: () => state.hardestSolvedRating >= 2500 },
  { id: 'mate_50', label: '💀 Matový špecialista', desc: 'Vyriešil si 50 matových puzzle', level: 2, check: () => ['mateIn1', 'mateIn2', 'mateIn3'].reduce((sum, t) => sum + ((state.themeStats[t] && state.themeStats[t].solved) || 0), 0) >= 50 },
  { id: 'blunder_30', label: '🕵 Neomylný', desc: '30 správnych odpovedí v rade v Detektívovi blunderov', level: 4, check: () => state.blunderBestStreak >= 30 },

  // Exploring Masters
  { id: 'masters_1',  label: '♟ Prvý rozbor',       desc: 'Dohral si prvú partiu majstra',                       level: 1, check: () => state.mastersGamesCompleted >= 1 },
  { id: 'masters_10', label: '♟ Študent histórie',  desc: 'Dohral si 10 partií majstrov',                         level: 3, check: () => state.mastersGamesCompleted >= 10 },
  ...MASTER_ACHIEVEMENTS,
  // prémiový pass eventu Majstri šachu — dúhový titul „Majster“ (jediný dúhový titul v hre)
  { id: 'pass_master', label: '🏆 Majster', desc: 'Dokončil si prémiový pass eventu Majstri šachu', title: 'Majster', titleStyle: 'rainbow',
    level: 5, check: () => state.passPremium && state.passStars >= 400 },

  // puzzle týždňa (boss)
  { id: 'boss_1',  label: '👑 Premožiteľ bossa', desc: 'Vyriešil si puzzle týždňa',        title: 'Premožiteľ bossa', level: 3, check: () => state.bossSolvedTotal >= 1 },
  { id: 'boss_5',  label: '👑 Lovec bossov',     desc: 'Vyriešil si 5 puzzle týždňa',      level: 4, check: () => state.bossSolvedTotal >= 5 },
  { id: 'boss_10', label: '👑 Kráľ bossov',      desc: 'Vyriešil si 10 puzzle týždňa',     title: 'Kráľ bossov', level: 5, check: () => state.bossSolvedTotal >= 10 },

  // vianočný event 2026 (dajú sa získať len počas eventu)
  { id: 'ev_games_10',   label: '🎄 Lovec darčekov',     desc: 'Odohral si 10 hier Jazdec a darčeky',              level: 1, check: () => state.eventGamesPlayed >= 10 },
  { id: 'ev_games_50',   label: '🎄 Vianočný jazdec',    desc: 'Odohral si 50 hier Jazdec a darčeky',              title: 'Vianočný jazdec', level: 3, check: () => state.eventGamesPlayed >= 50 },
  { id: 'ev_perfect_1',  label: '🎁 Všetky darčeky',     desc: 'Zobral si všetkých 5 darčekov v jednej hre',       level: 1, check: () => state.eventPerfectGames >= 1 },
  { id: 'ev_perfect_10', label: '🎁 Majster jazdec',     desc: '10-krát si zobral všetkých 5 darčekov',            level: 3, check: () => state.eventPerfectGames >= 10 },
  { id: 'ev_gifts_100',  label: '🎁 Plný sáčok',         desc: 'Celkovo si získal 100 darčekových mincí',          level: 2, check: () => state.giftCoinsEarnedTotal >= 100 },
  { id: 'ev_tree_10',    label: '🎄 Ozdobený stromček',  desc: 'Na stromčeku máš naraz 10 ozdôb',                  level: 1, check: () => Object.keys(state.treeSlots).filter(k => k.startsWith('o')).length >= 10 },
  { id: 'ev_tree_full',  label: '🎄 Dokonalý stromček',  desc: 'Všetky miesta na stromčeku aj pod ním sú obsadené', level: 3, check: () => Object.keys(state.treeSlots).length >= 19 },
  { id: 'ev_tree_fx',    label: '✨ Rozsvietený stromček', desc: 'Na stromčeku máš zapnuté všetky 3 efekty',       level: 2, check: () => ['fx_lights', 'fx_tinsel', 'fx_snow'].every(k => state.treeToggles[k]) },
  { id: 'ev_icons_all',  label: '🎅 Vianočný zberateľ',  desc: 'Vlastníš všetkých 8 vianočných ikon z obchodu',    level: 3, check: () => ['tree', 'gift', 'cookie', 'bell', 'snowman', 'deer', 'star', 'santa'].every(k => state.ownedItems.includes('icon_xmas_' + k)) },
  { id: 'ev_advent_10',  label: '📅 Adventník',          desc: 'Otvoril si 10 okienok adventného kalendára',      level: 2, check: () => state.adventOpened.length >= 10 },
  { id: 'ev_advent_24',  label: '📅 Celý advent',        desc: 'Otvoril si všetkých 24 okienok adventného kalendára', title: 'Adventník', level: 4, check: () => state.adventOpened.length >= 24 },

  // 🐾 Šachový maznáčik
  { id: 'pet_hatch',  label: '🐣 Vyliahol sa!',        desc: 'Tvoj maznáčik sa vyliahol z vajíčka',       level: 1, check: () => !!state.pet.type && state.pet.xp >= 5 },
  { id: 'pet_big',    label: '🐾 Dobrá opatera',       desc: 'Tvoj maznáčik vyrástol na veľkého',         level: 3, check: () => !!state.pet.type && state.pet.xp >= 150 },
  { id: 'pet_legend', label: '✨ Legendárny maznáčik', desc: 'Tvoj maznáčik dosiahol najvyššie štádium',  title: 'Najlepší opatrovník', level: 4, check: () => !!state.pet.type && state.pet.xp >= 500 },
  { id: 'pet_style',  label: '🎩 Módna prehliadka',    desc: 'Maznáčik má na sebe čiapku, okuliare aj ozdobu na krku', level: 2, check: () => ['hat', 'eyes', 'neck'].every(k => state.pet.wear[k]) },

  // 🎡 Koleso šťastia
  { id: 'wheel_10',      label: '🎡 Točí sa to!',       desc: 'Zatočil si kolesom šťastia 10-krát',             level: 1, check: () => (state.wheel.spins || 0) >= 10 },
  { id: 'wheel_jackpot', label: '🍀 Jackpot!',           desc: 'Na kolese šťastia ti padol jackpot',             title: 'Šťastlivec', level: 3, check: () => (state.wheel.jackpots || 0) >= 1 },

  // 💘 Valentínsky mini event 2027 (dajú sa získať len počas eventu)
  { id: 'val_perfect_5',  label: '🏹 Amorov strelec',      desc: '5-krát si zobral všetkých 5 srdiečok v hre Strelec a srdiečka', level: 2, check: () => state.val.perfect >= 5 },
  { id: 'val_hearts_100', label: '💘 Zamilovaný do šachu', desc: 'Celkovo si získal 100 srdiečok 💝',                           title: 'Zamilovaný do šachu', level: 3, check: () => state.val.earned >= 100 },
  { id: 'val_icons_all',  label: '💝 Valentínsky zberateľ', desc: 'Vlastníš všetkých 5 valentínskych ikon z obchodu',           level: 3, check: () => ['choco', 'letter', 'rose', 'teddy', 'cupid'].every(k => state.ownedItems.includes('icon_val_' + k)) },

  // 🎓 Šachová akadémia
  { id: 'ac_lesson_1',  label: '🎓 Prvá hodina',     desc: 'Dokončil si prvú lekciu Šachovej akadémie',  level: 1, check: () => acDone() >= 1 },
  { id: 'ac_lesson_10', label: '🎓 Snaživý žiak',    desc: 'Dokončil si 10 lekcií akadémie',            level: 2, check: () => acDone() >= 10 },
  { id: 'ac_lesson_all', label: '🎓 Všetky lekcie',  desc: 'Dokončil si všetkých ' + AC_LESSONS.length + ' lekcií akadémie', level: 4, check: () => acDone() >= AC_LESSONS.length },
  { id: 'ac_three_10',  label: '⭐ Jednotkár',        desc: '10 lekcií akadémie na ⭐⭐⭐',                level: 2, check: () => acThree() >= 10 },
  { id: 'ac_three_all', label: '⭐ Premiant',         desc: 'Všetky lekcie akadémie na ⭐⭐⭐',            title: 'Premiant', level: 5, check: () => acThree() >= AC_LESSONS.length },
  ...ACADEMY.map(c => ({
    id: 'ac_exam_' + c.id, label: c.icon + ' ' + AC_EXAM_TITLES[c.id][0],
    desc: 'Splnil si skúšku kapitoly „' + c.name + '“ v akadémii',
    title: AC_EXAM_TITLES[c.id][0], level: AC_EXAM_TITLES[c.id][1], check: () => acExam(c.id),
  })),
  { id: 'ac_graduate',  label: '🎓 Absolvent',        desc: 'Splnil si všetky skúšky Šachovej akadémie',  title: 'Absolvent akadémie', level: 5, check: () => ACADEMY.every(c => acExam(c.id)) },

  { id: 'night_owl',   label: '🦉 Nočná sova',   desc: 'Vyriešil si puzzle medzi polnocou a 4:00',  title: 'Nočná sova', level: 1, check: () => state.solvedAtNight },
  { id: 'early_bird',  label: '🐦 Ranné vtáča',  desc: 'Vyriešil si puzzle medzi 5:00 a 7:00',      level: 1, check: () => state.solvedAtDawn },
]

// Tituly = achievementy s poľom `title` (poradie ako v zozname)
export function getTitles() {
  return ACHIEVEMENTS.filter(a => a.title)
}

export function titleById(id) {
  return ACHIEVEMENTS.find(a => a.id === id && a.title) || null
}

export function checkAchievements() {
  // Musí bežať pred odomykaním nižšie, inak by nové achievementy dostali diamanty dvakrát.
  backfillAchievementDiamonds()
  ACHIEVEMENTS.forEach(a => {
    if (!state.unlockedAchievements.includes(a.id) && a.check()) {
      state.unlockedAchievements.push(a.id)
      soundAchievement()
      const l = ACHIEVEMENT_LEVELS[a.level]
      addDiamonds(l.diamonds)
      showAchievementPopup({ label: a.label, desc: a.desc + ' · ' + l.icon + ' ' + l.name + ' · +' + l.diamonds + ' 💎' + (a.title ? ' · 🏷 nový titul „' + a.title + '“' : '') })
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
      <div class="achievement-item level-border-${a.level} ${unlocked ? 'unlocked' : 'locked'}">
        <div class="achievement-icon">${unlocked ? a.label.split(' ')[0] : '🔒'}</div>
        <div class="achievement-text">
          <div class="achievement-name">${a.label}</div>
          <div class="achievement-desc">${a.desc}</div>
          ${levelBadgeHtml(a.level)}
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
