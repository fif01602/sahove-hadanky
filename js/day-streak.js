// SÉRIA DNÍ — deň sa počíta, keď hráč vyrieši aspoň 1 puzzle bez nápovedy
// a bez zobrazenia riešenia. Keď celý deň vynechá, séria padne na 0.
// Zmrazovače série (kupujú sa v obchode) vynechané dni automaticky pokryjú.

import { state, saveAll } from './state.js'
import { getTodayString, getYesterdayString } from './utils.js'
import { showAchievementPopup } from './popup.js'
import { soundAchievement } from './audio.js'
import { recordDay } from './day-stats.js'
import { recordMonthlySolve } from './monthly.js'

export const MAX_FREEZERS = 3
const HISTORY_DAYS = 60
const DAY_MS = 24 * 60 * 60 * 1000
const WEEKDAYS = ['Po', 'Ut', 'St', 'Št', 'Pi', 'So', 'Ne']

// Volá sa pri štarte: ak posledný splnený deň nie je dnes ani včera,
// aspoň jeden deň chýba. Ak má hráč dosť zmrazovačov na všetky vynechané
// dni, minú sa a séria pokračuje (nezvýši sa, len sa nepreruší).
// Inak je séria stratená a zmrazovače ostanú.
function checkStreakLost() {
  const last = state.lastStreakDay
  const today = getTodayString()
  if (!last || last === today || last === getYesterdayString()) return
  if (state.dayStreak === 0) return

  const missed = Math.round((new Date(today + 'T00:00:00Z') - new Date(last + 'T00:00:00Z')) / DAY_MS) - 1
  if (missed <= state.streakFreezers) {
    state.streakFreezers -= missed
    for (let i = 1; i <= missed; i++) state.streakFrozenDays.push(addDays(last, i))
    state.streakFrozenDays = state.streakFrozenDays.slice(-HISTORY_DAYS)
    state.lastStreakDay = getYesterdayString()
    saveAll()
    showAchievementPopup({
      title: '❄️ Séria zachránená',
      label: '❄️ ' + daysLabel(state.dayStreak) + ' ostáva',
      desc: 'Použité zmrazovače: ' + missed + ' · zostáva ' + state.streakFreezers + ' / ' + MAX_FREEZERS
    })
    return
  }

  state.lostDayStreak = state.dayStreak
  state.dayStreak = 0
  saveAll()
}

// Prekreslí tlačidlo (a otvorený panel) — napr. po kúpe zmrazovača.
export function refreshStreakUi() {
  renderStreakButton()
  if (document.getElementById('streakPanel').classList.contains('open')) renderStreakPanel()
}

export function initDayStreak() {
  checkStreakLost()
  renderStreakButton()
  document.addEventListener('click', e => {
    const panel = document.getElementById('streakPanel')
    if (panel.classList.contains('open') && !e.target.closest('#streakPanel, #streakBtn')) {
      panel.classList.remove('open')
    }
  })
}

// Volať po každom správne vyriešenom puzzle (normálny režim, tréning,
// denná výzva, Rush, akadémia). Za deň sa séria zvýši len raz.
// clean: režimy s vlastnou šachovnicou (akadémia) povedia samy, či bolo riešenie bez nápovedy;
// bez parametra sa použijú príznaky hlavného puzzle.
export function recordStreakSolve(clean) {
  recordMonthlySolve()
  recordDay({ solved: 1 }) // štatistika dňa (týždenný súhrn, rekordy) — ráta sa každé vyriešené
  if (clean === undefined ? (state.hintTaken || state.solutionShown) : !clean) return
  const today = getTodayString()
  if (state.lastStreakDay === today) return

  state.dayStreak = state.lastStreakDay === getYesterdayString() ? state.dayStreak + 1 : 1
  state.lastStreakDay = today
  state.bestDayStreak = Math.max(state.bestDayStreak, state.dayStreak)
  state.lostDayStreak = 0
  state.streakDayHistory = [...state.streakDayHistory.filter(d => d !== today), today].slice(-HISTORY_DAYS)
  saveAll()

  renderStreakButton(true)
  if (document.getElementById('streakPanel').classList.contains('open')) renderStreakPanel()
  soundAchievement()
  showAchievementPopup({
    title: '🔥 Séria dní',
    label: '🔥 ' + daysLabel(state.dayStreak),
    desc: state.dayStreak === 1 ? 'Séria začala! Príď zajtra a pokračuj.' : 'Séria predĺžená! Príď aj zajtra.'
  })
}

function daysLabel(n) {
  if (n === 1) return '1 deň'
  if (n >= 2 && n <= 4) return n + ' dni'
  return n + ' dní'
}

function doneToday() {
  return state.lastStreakDay === getTodayString()
}

function renderStreakButton(justExtended = false) {
  const btn = document.getElementById('streakBtn')
  document.getElementById('streakCount').textContent = state.dayStreak
  btn.classList.toggle('done', doneToday())
  btn.classList.toggle('pending', !doneToday())
  btn.title = doneToday()
    ? 'Séria dní: ' + daysLabel(state.dayStreak) + ' — dnes splnené ✓'
    : 'Séria dní: ' + daysLabel(state.dayStreak) + ' — vyrieš dnes aspoň 1 puzzle!'
  if (justExtended) {
    btn.classList.remove('bump')
    void btn.offsetWidth
    btn.classList.add('bump')
  }
}

export function toggleStreakPanel() {
  const panel = document.getElementById('streakPanel')
  const open = !panel.classList.contains('open')
  panel.classList.toggle('open', open)
  if (open) renderStreakPanel()
}

// Dátumy sú reťazce 'YYYY-MM-DD' (miestny deň z getTodayString()). UTC sa tu
// používa len na aritmetiku nad týmto reťazcom, takže časové pásmo ho neposunie.
function addDays(iso, n) {
  const d = new Date(iso + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

function weekDaysHtml() {
  const today = getTodayString()
  const weekday = (new Date(today + 'T00:00:00Z').getUTCDay() + 6) % 7 // Po = 0
  const monday = addDays(today, -weekday)
  return WEEKDAYS.map((name, i) => {
    const day = addDays(monday, i)
    let cls = 'future'
    let mark = ''
    if (state.streakDayHistory.includes(day)) { cls = 'done'; mark = '🔥' }
    else if (state.streakFrozenDays.includes(day)) { cls = 'frozen'; mark = '❄️' }
    else if (day === today) { cls = 'today'; mark = '?' }
    else if (day < today) { cls = 'missed'; mark = '·' }
    return `
      <div class="streak-day ${cls}">
        <span class="streak-day-mark">${mark}</span>
        <span class="streak-day-name">${name}</span>
      </div>`
  }).join('')
}

function renderStreakPanel() {
  const panel = document.getElementById('streakPanel')
  let message
  if (doneToday()) message = '✅ Dnes máš splnené. Príď zajtra a sériu predĺžiš.'
  else if (state.dayStreak > 0) message = '⚠️ Dnes ešte nič. Vyrieš aspoň 1 puzzle, inak sériu stratíš!'
  else if (state.lostDayStreak > 0) message = '💔 Séria ' + daysLabel(state.lostDayStreak) + ' sa prerušila. Začni novú ešte dnes!'
  else message = '▶️ Vyrieš 1 puzzle a začni sériu.'

  panel.innerHTML = `
    <div class="streak-hero ${doneToday() ? 'done' : ''}">
      <span class="streak-hero-flame">🔥</span>
      <div>
        <div class="streak-hero-count">${daysLabel(state.dayStreak)}</div>
        <div class="streak-hero-best">Najdlhšia séria: ${daysLabel(state.bestDayStreak)}</div>
      </div>
    </div>
    <div class="streak-week">${weekDaysHtml()}</div>
    <p class="streak-message">${message}</p>
    <p class="streak-rule">Deň sa počíta, keď vyriešiš aspoň 1 puzzle <b>bez nápovedy</b> a <b>bez zobrazenia riešenia</b>.</p>
    <div class="streak-freezers">
      <span>❄️ Zmrazovače: <b>${state.streakFreezers} / ${MAX_FREEZERS}</b></span>
      <button data-action="openShop" data-tab="freezer">🛒 Obchod</button>
    </div>
  `
}
