// Zvukové efekty generované cez Web Audio API (žiadne zvukové súbory).

import { isSoundOn } from './settings.js'

const audioCtx = new (window.AudioContext || window.webkitAudioContext)()

function playTone(frequency, duration, type = 'sine', volume = 0.3) {
  if (!isSoundOn()) return
  const oscillator = audioCtx.createOscillator()
  const gainNode = audioCtx.createGain()
  oscillator.connect(gainNode)
  gainNode.connect(audioCtx.destination)
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, audioCtx.currentTime)
  gainNode.gain.setValueAtTime(volume, audioCtx.currentTime)
  gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration)
  oscillator.start(audioCtx.currentTime)
  oscillator.stop(audioCtx.currentTime + duration)
}

export function soundCorrect() { playTone(520, 0.15) }
export function soundWrong() { playTone(180, 0.3, 'sawtooth', 0.2) }

export function soundSolved() {
  playTone(520, 0.15)
  setTimeout(() => playTone(660, 0.15), 150)
  setTimeout(() => playTone(780, 0.25), 300)
}

export function soundAchievement() {
  playTone(400, 0.1)
  setTimeout(() => playTone(600, 0.1), 100)
  setTimeout(() => playTone(800, 0.1), 200)
  setTimeout(() => playTone(1000, 0.2), 300)
}
