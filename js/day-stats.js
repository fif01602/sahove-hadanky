// ŠTATISTIKY PO DŇOCH — koľko puzzle a mincí si získal v ktorý deň a rating na konci dňa.
// Z nich sa robí TÝŽDENNÝ SÚHRN (ukáže sa raz v novom týždni za minulý týždeň)
// a OSOBNÉ REKORDY v profile (najviac puzzle za deň, najrýchlejšie puzzle).

import { state, saveAll } from './state.js'
import { getTodayString, getWeekStartString } from './utils.js'
import { showAchievementPopup } from './popup.js'

const KEEP_DAYS = 21
const DAY_NAMES = ['nedeľa', 'pondelok', 'utorok', 'streda', 'štvrtok', 'piatok', 'sobota']

function parseDate(str) {
  const [y, m, d] = str.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function dateStr(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}

function addDays(str, n) {
  const d = parseDate(str)
  d.setDate(d.getDate() + n)
  return dateStr(d)
}

// Volá day-streak.js (každé vyriešené puzzle) a coins.js (každá získaná minca)
export function recordDay({ solved = 0, coins = 0 } = {}) {
  const today = getTodayString()
  const day = state.dayStats[today] || (state.dayStats[today] = { s: 0, c: 0, r: state.playerRating })
  day.s += solved
  day.c += coins
  day.r = state.playerRating
  // staré dni zahodíme
  const cutoff = addDays(today, -KEEP_DAYS)
  Object.keys(state.dayStats).forEach(k => { if (k < cutoff) delete state.dayStats[k] })

  if (solved && day.s > state.recordDaySolved) {
    const hadRecord = state.recordDaySolved >= 5
    state.recordDaySolved = day.s
    // popup raz za deň, keď prekonáš starý rekord (nie pri úplne prvých puzzle)
    if (hadRecord && state.recordDayPopupDate !== today) {
      state.recordDayPopupDate = today
      showAchievementPopup({ title: '🏅 Nový osobný rekord!', label: '📅 Najviac puzzle za deň', desc: 'Dnes už ' + day.s + ' puzzle — a ešte nekončíš?' })
    }
  }
  saveAll()
}

// Najrýchlejšie vyriešené puzzle (bez chyby a nápovedy), v sekundách
export function recordSolveTime(seconds) {
  if (!(seconds > 0)) return
  if (state.fastestSolve && seconds >= state.fastestSolve) return
  const hadRecord = state.fastestSolve > 0
  state.fastestSolve = seconds
  saveAll()
  if (hadRecord) showAchievementPopup({ title: '🏅 Nový osobný rekord!', label: '⏱ Najrýchlejšie puzzle', desc: 'Vyriešené za ' + seconds + ' s!' })
}

// ---------- týždenný súhrn ----------

function weekTotals(monday) {
  let solved = 0, coins = 0, active = 0, best = null
  for (let i = 0; i < 7; i++) {
    const key = addDays(monday, i)
    const d = state.dayStats[key]
    if (!d) continue
    solved += d.s
    coins += d.c
    if (d.s > 0) active++
    if (d.s > 0 && (!best || d.s > best.s)) best = { s: d.s, day: DAY_NAMES[parseDate(key).getDay()] }
  }
  return { solved, coins, active, best }
}

// rating na konci posledného zaznamenaného dňa pred daným dátumom (vrátane)
function ratingAt(dateKey) {
  const keys = Object.keys(state.dayStats).filter(k => k <= dateKey).sort()
  return keys.length ? state.dayStats[keys[keys.length - 1]].r : null
}

function trend(now, before) {
  if (before === null || before === undefined) return ''
  const diff = now - before
  if (diff > 0) return `<span class="ws-up">▲ ${diff}</span>`
  if (diff < 0) return `<span class="ws-down">▼ ${-diff}</span>`
  return '<span class="ws-same">=</span>'
}

export function initWeeklySummary() {
  const thisWeek = getWeekStartString()
  if (state.weeklySummaryWeek === thisWeek) return
  const lastWeek = addDays(thisWeek, -7)
  const last = weekTotals(lastWeek)
  state.weeklySummaryWeek = thisWeek
  saveAll()
  if (!last.solved) return // minulý týždeň si nehral (alebo sa ešte nezaznamenával)

  const prev = weekTotals(addDays(lastWeek, -7))
  const hasPrev = prev.solved > 0
  const rEnd = ratingAt(addDays(lastWeek, 6))
  const rStart = ratingAt(addDays(lastWeek, -1))
  const fmt = s => parseDate(s).getDate() + '. ' + (parseDate(s).getMonth() + 1) + '.'

  const backdrop = document.createElement('div')
  backdrop.className = 'ws-backdrop'
  backdrop.innerHTML = `
    <div class="ws-modal glass">
      <div class="ws-title">📊 Tvoj týždeň</div>
      <div class="ws-sub">${fmt(lastWeek)} – ${fmt(addDays(lastWeek, 6))}</div>
      <div class="ws-grid">
        <div class="ws-item"><span>🧩 Vyriešené puzzle</span><b>${last.solved} ${hasPrev ? trend(last.solved, prev.solved) : ''}</b></div>
        <div class="ws-item"><span>🪙 Získané mince</span><b>${last.coins} ${hasPrev ? trend(last.coins, prev.coins) : ''}</b></div>
        <div class="ws-item"><span>📅 Aktívne dni</span><b>${last.active} / 7</b></div>
        ${rEnd !== null ? `<div class="ws-item"><span>🏆 Rating</span><b>${rEnd} ${trend(rEnd, rStart)}</b></div>` : ''}
        ${last.best ? `<div class="ws-item ws-wide"><span>⭐ Najlepší deň</span><b>${last.best.day} · ${last.best.s} puzzle</b></div>` : ''}
      </div>
      ${hasPrev ? '<div class="ws-note">Šípky porovnávajú s týždňom predtým.</div>' : ''}
      <button class="ws-close">Super, ide sa ďalej! 💪</button>
    </div>`
  backdrop.addEventListener('click', e => {
    if (e.target === backdrop || e.target.closest('.ws-close')) backdrop.remove()
  })
  setTimeout(() => document.body.appendChild(backdrop), 1200)
}
