import { state } from './state.js'

export function getTimeBonus() {
  if (state.timer <= 10) return 3
  if (state.timer <= 30) return 2
  if (state.timer <= 60) return 1
  return 0
}

export function updateBonusPoints() {
  document.getElementById('bonusPoints').innerHTML = '⚡ Bonus: ' + state.bonusPoints
}

export function updateBestStreak() {
  document.getElementById('bestStreak').innerHTML = '🥇 Najlepší streak: ' + state.bestStreak
}

export function updateTotalSolved() {
  document.getElementById('totalSolved').innerHTML = '📊 Celkovo: ' + state.solvedPuzzleIds.length
  updateProgressBar()
}

export function updateProgressBar() {
  const total = state.allPuzzles.length
  if (total === 0) return
  const percent = Math.round((state.solvedPuzzleIds.length / total) * 100)
  const bar = document.getElementById('progressBar')
  const label = document.getElementById('progressLabel')
  if (bar) bar.style.width = percent + '%'
  if (label) label.textContent = percent + '% (' + state.solvedPuzzleIds.length + ' / ' + total + ')'
}

export function showStats() {
  const avgTime = state.solvedPuzzleIds.length > 0
    ? Math.round(state.totalTime / state.solvedPuzzleIds.length)
    : 0

  const statsEl = document.getElementById('stats')
  statsEl.style.display = 'block'
  statsEl.innerHTML = `
    <h2>🎉 Všetky puzzle vyriešené!</h2>
    <div class="stats-grid">
      <div class="stat-item">
        <span class="stat-label">🏆 Finálny rating</span>
        <span class="stat-value">${state.playerRating}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">✅ Vyriešené puzzle</span>
        <span class="stat-value">${state.solvedPuzzleIds.length}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">🔥 Najlepší streak</span>
        <span class="stat-value">${state.bestStreak}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">⚡ Rush rekord</span>
        <span class="stat-value">${state.rushBestScore}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">⏱ Priemerný čas</span>
        <span class="stat-value">${avgTime}s</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">⏱ Celkový čas</span>
        <span class="stat-value">${Math.round(state.totalTime / 60)} min</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">📅 Denný streak</span>
        <span class="stat-value">${state.dailyStreak} dní</span>
      </div>
    </div>
    <button data-action="resetAll" style="margin-top:20px;">
      🔄 Začať odznova
    </button>
  `
}
