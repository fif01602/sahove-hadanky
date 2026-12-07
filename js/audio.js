// Zvukové efekty generované cez Web Audio API (žiadne zvukové súbory).
// Zvukové balíčky z obchodu (state.equippedSound) menia tóny, nie počet zvukov.

import { isSoundOn } from './settings.js'
import { state } from './state.js'

const audioCtx = new (window.AudioContext || window.webkitAudioContext)()

function playTone(frequency, duration, type = 'sine', volume = 0.3, delay = 0) {
  if (!isSoundOn()) return
  const t = audioCtx.currentTime + delay
  const oscillator = audioCtx.createOscillator()
  const gainNode = audioCtx.createGain()
  oscillator.connect(gainNode)
  gainNode.connect(audioCtx.destination)
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, t)
  gainNode.gain.setValueAtTime(0.0001, t)
  gainNode.gain.exponentialRampToValueAtTime(volume, t + 0.005)
  gainNode.gain.exponentialRampToValueAtTime(0.001, t + duration)
  oscillator.start(t)
  oscillator.stop(t + duration + 0.02)
}

// [frekvencia, dĺžka, typ vlny, hlasitosť, oneskorenie v s]
const PACKS = {
  classic: {
    correct: [[520, 0.15]],
    wrong: [[180, 0.3, 'sawtooth', 0.2]],
    solved: [[520, 0.15], [660, 0.15, 'sine', 0.3, 0.15], [780, 0.25, 'sine', 0.3, 0.3]],
    achievement: [[400, 0.1], [600, 0.1, 'sine', 0.3, 0.1], [800, 0.1, 'sine', 0.3, 0.2], [1000, 0.2, 'sine', 0.3, 0.3]],
  },
  // Drevo — tlmené „ťuknutia“ ako figúrka na drevenej šachovnici
  wood: {
    correct: [[190, 0.07, 'triangle', 0.5], [95, 0.09, 'sine', 0.35]],
    wrong: [[110, 0.18, 'triangle', 0.45], [82, 0.25, 'sine', 0.3, 0.06]],
    solved: [[262, 0.1, 'triangle', 0.4], [330, 0.1, 'triangle', 0.4, 0.12], [392, 0.18, 'triangle', 0.45, 0.24]],
    achievement: [[196, 0.09, 'triangle', 0.4], [262, 0.09, 'triangle', 0.4, 0.1], [330, 0.09, 'triangle', 0.4, 0.2], [392, 0.22, 'triangle', 0.45, 0.3]],
  },
  // Retro — 8-bitové pípania ako zo starých hier
  retro: {
    correct: [[880, 0.06, 'square', 0.12], [1320, 0.08, 'square', 0.12, 0.06]],
    wrong: [[220, 0.12, 'square', 0.13], [165, 0.2, 'square', 0.13, 0.12]],
    solved: [[523, 0.08, 'square', 0.12], [659, 0.08, 'square', 0.12, 0.09], [784, 0.08, 'square', 0.12, 0.18], [1047, 0.2, 'square', 0.12, 0.27]],
    achievement: [[784, 0.07, 'square', 0.12], [988, 0.07, 'square', 0.12, 0.08], [1175, 0.07, 'square', 0.12, 0.16], [1568, 0.25, 'square', 0.12, 0.24]],
  },
  // Kúzlo — zvončeky so zvonivým dozvukom
  magic: {
    correct: [[1047, 0.35, 'sine', 0.2], [1568, 0.3, 'sine', 0.1, 0.02]],
    wrong: [[311, 0.35, 'sine', 0.22], [294, 0.4, 'sine', 0.15, 0.05]],
    solved: [[1047, 0.4, 'sine', 0.18], [1319, 0.4, 'sine', 0.18, 0.1], [1568, 0.4, 'sine', 0.18, 0.2], [2093, 0.6, 'sine', 0.15, 0.3]],
    achievement: [[1568, 0.3, 'sine', 0.15], [1760, 0.3, 'sine', 0.15, 0.08], [2093, 0.3, 'sine', 0.15, 0.16], [2637, 0.7, 'sine', 0.15, 0.24]],
  },
}

function play(kind, pack) {
  const p = PACKS[pack] || PACKS[(state.equippedSound || 'sound_classic').replace('sound_', '')] || PACKS.classic
  p[kind].forEach(args => playTone(...args))
}

export function soundCorrect() { play('correct') }
export function soundWrong() { play('wrong') }
export function soundSolved() { play('solved') }
export function soundAchievement() { play('achievement') }

// Ukážka balíčka v obchode (bez ohľadu na nasadený)
export function previewSoundPack(pack) {
  play('correct', pack)
  setTimeout(() => play('solved', pack), 450)
}
