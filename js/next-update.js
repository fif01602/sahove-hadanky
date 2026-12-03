// ODPOČET DO ĎALŠIEHO UPDATU — kartička pod bannerom eventu.
// Po uplynutí dátumu sa sama skryje.

const NEXT_UPDATE = {
  date: '2027-01-06T20:00:00', // 6. 1. 2027 o 20:00, miestny čas
  label: 'Nový herný mód',
  name: 'Exploring Masters',
}

let interval = null

export function initNextUpdate() {
  render()
  interval = setInterval(render, 1000)
}

function render() {
  const el = document.getElementById('nextUpdate')
  const ms = new Date(NEXT_UPDATE.date) - Date.now()
  if (ms <= 0) {
    el.hidden = true
    clearInterval(interval)
    return
  }
  el.hidden = false

  const total = Math.floor(ms / 1000)
  const parts = [
    [Math.floor(total / 86400), 'd'],
    [Math.floor((total % 86400) / 3600), 'h'],
    [Math.floor((total % 3600) / 60), 'm'],
    [total % 60, 's'],
  ]
  el.innerHTML = `
    <span class="next-update-label">🔜 Ďalší update · ${NEXT_UPDATE.label}</span>
    <span class="next-update-name">${NEXT_UPDATE.name}</span>
    <span class="next-update-timer">
      ${parts.map(([n, unit]) => `<span class="nu-part"><b>${String(n).padStart(2, '0')}</b>${unit}</span>`).join('')}
    </span>
  `
}
