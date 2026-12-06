// ODPOČTY DO ĎALŠÍCH UPDATOV — kartičky pod bannerom eventu.
// Zobrazia sa zoradené od najbližšieho; každá sa po uplynutí dátumu sama skryje.

const UPDATES = [
  {
    date: '2026-12-24T20:00:00', // 24. 12. 2026 o 20:00, miestny čas
    label: '🎆 Mini update',
    name: 'Ohňostroj',
    note: 'Ozdob si vlastný ohňostroj za 🎁 · termín sa môže posunúť',
  },
  {
    date: '2027-01-06T20:00:00', // 6. 1. 2027 o 20:00, miestny čas
    label: '🔜 Ďalší update · Nový herný mód',
    name: 'Exploring Masters',
  },
]

let interval = null

export function initNextUpdate() {
  render()
  interval = setInterval(render, 1000)
}

function countdownHtml(ms) {
  const total = Math.floor(ms / 1000)
  const parts = [
    [Math.floor(total / 86400), 'd'],
    [Math.floor((total % 86400) / 3600), 'h'],
    [Math.floor((total % 3600) / 60), 'm'],
    [total % 60, 's'],
  ]
  return parts.map(([n, unit]) => `<span class="nu-part"><b>${String(n).padStart(2, '0')}</b>${unit}</span>`).join('')
}

function render() {
  const el = document.getElementById('nextUpdate')
  const now = Date.now()
  const upcoming = UPDATES
    .map(u => ({ ...u, ms: new Date(u.date) - now }))
    .filter(u => u.ms > 0)
    .sort((a, b) => a.ms - b.ms)

  if (upcoming.length === 0) {
    el.hidden = true
    clearInterval(interval)
    return
  }
  el.hidden = false
  el.innerHTML = upcoming.map(u => `
    <div class="next-update-card">
      <span class="next-update-label">${u.label}</span>
      <span class="next-update-name">${u.name}</span>
      <span class="next-update-timer">${countdownHtml(u.ms)}</span>
      ${u.note ? `<span class="next-update-note">${u.note}</span>` : ''}
    </div>
  `).join('')
}
