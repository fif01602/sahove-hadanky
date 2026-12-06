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
  // Trieda na <body> vypne CSS animácie v celej hre (viď base.css)
  document.body.classList.toggle('no-animations', !areAnimationsOn())
}
