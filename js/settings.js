// NASTAVENIA — zvuk a animácie (tlačidlá v menu 🎮 Hry → Vzhľad).
// Ukladajú sa v localStorage; audio.js a confetti.js sa ich pýtajú pred prehraním.

export function isSoundOn() {
  return localStorage.getItem('soundOff') !== 'true'
}

export function areAnimationsOn() {
  return localStorage.getItem('animationsOff') !== 'true'
}

export function toggleSound() {
  localStorage.setItem('soundOff', isSoundOn() ? 'true' : 'false')
  renderSettings()
}

export function toggleTips() {
  localStorage.setItem('tipsOff', localStorage.getItem('tipsOff') === 'true' ? 'false' : 'true')
  renderSettings()
  const card = document.getElementById('tipCard')
  if (card && localStorage.getItem('tipsOff') === 'true') card.hidden = true
}

export function toggleCoords() {
  localStorage.setItem('coordsOff', localStorage.getItem('coordsOff') === 'true' ? 'false' : 'true')
  renderSettings()
}

export function toggleAnimations() {
  localStorage.setItem('animationsOff', areAnimationsOn() ? 'true' : 'false')
  renderSettings()
}

export function initSettings() {
  renderSettings()
}

function renderSettings() {
  document.getElementById('soundToggle').textContent = isSoundOn() ? '🔊 Zvuk: zapnutý' : '🔇 Zvuk: vypnutý'
  document.getElementById('animToggle').textContent = areAnimationsOn() ? '✨ Animácie: zapnuté' : '⏸ Animácie: vypnuté'
  document.getElementById('tipsToggle').textContent = localStorage.getItem('tipsOff') === 'true' ? '💡 Tip dňa: vypnutý' : '💡 Tip dňa: zapnutý'
  document.getElementById('coordsToggle').textContent = localStorage.getItem('coordsOff') === 'true' ? '🔤 Súradnice: vypnuté' : '🔤 Súradnice: zapnuté'
  document.body.classList.toggle('no-coords', localStorage.getItem('coordsOff') === 'true')
  // Trieda na <body> vypne CSS animácie v celej hre (viď base.css)
  document.body.classList.toggle('no-animations', !areAnimationsOn())
}
