// 🎵 HUDBA ŠŤASTNEJ HODINKY — veselá 8-bitová melódia generovaná cez Web Audio
// (žiadne súbory, žiadne autorské práva). Vo 🔥 finále je rýchlejšia a o tón vyššie.
// Prehliadač dovolí zvuk až po prvom kliknutí/stlačení klávesy na stránke.
// Nehrá, keď má hráč vypnuté zvuky v nastaveniach alebo hudbu stlmenú v banneri (🔇).

import { isSoundOn } from './settings.js'

const MUTE_KEY = 'hhMusicOff'
const VOLUME = 0.07

// 8 taktov po 8 osminách. Melódia: poltóny od C5 (null = pauza). Akordy: koreň basy od C3.
const MELODY = [
  [4, 7, 12, null, 7, 4, 7, null],
  [2, 7, 11, null, 14, 11, 7, null],
  [0, 4, 9, null, 12, 9, 4, null],
  [9, 12, 17, null, 12, 9, 5, null],
  [7, 7, 9, 7, 4, 0, 2, 4],
  [2, null, 2, 4, 2, -1, -5, null],
  [0, 2, 5, 9, 7, 5, 4, 2],
  [2, null, 7, null, 11, null, 14, null],
]
const ROOTS = [0, -5, -3, -7, 0, -5, -7, -5]          // C G Am F C G F G
const CHORDS = [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12], [0, 4, 7], [7, 11, 14], [5, 9, 12], [7, 11, 14]]

let ctx = null
let master = null
let noise = null
let timer = null
let playing = false
let final = false
let step = 0          // osmina v rámci 8 taktov (0–63)
let nextTime = 0
let unlocked = false

const freq = (base, semi) => base * Math.pow(2, semi / 12)
export const isMusicMuted = () => localStorage.getItem(MUTE_KEY) === '1'

function ensureCtx() {
  if (ctx) return ctx
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return null
  ctx = new AC()
  master = ctx.createGain()
  master.gain.value = VOLUME
  master.connect(ctx.destination)
  // krátky šum na činelky
  noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.05), ctx.sampleRate)
  const d = noise.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length)
  return ctx
}

function tone(f, t, dur, type, vol) {
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(f, t)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g)
  g.connect(master)
  o.start(t)
  o.stop(t + dur + 0.02)
}

function hat(t, vol) {
  const s = ctx.createBufferSource()
  s.buffer = noise
  const f = ctx.createBiquadFilter()
  f.type = 'highpass'
  f.frequency.value = 7000
  const g = ctx.createGain()
  g.gain.value = vol
  s.connect(f); f.connect(g); g.connect(master)
  s.start(t)
}

function kick(t) {
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.frequency.setValueAtTime(150, t)
  o.frequency.exponentialRampToValueAtTime(45, t + 0.12)
  g.gain.setValueAtTime(0.9, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15)
  o.connect(g); g.connect(master)
  o.start(t); o.stop(t + 0.17)
}

// Naplánuje jednu osminu (melódia, basa, bubny; vo finále aj iskrivé šestnástiny).
function scheduleStep(i, t, eighth) {
  const bar = Math.floor(i / 8) % 8
  const pos = i % 8
  const up = final ? 2 : 0
  const m = MELODY[bar][pos]
  if (m !== null) tone(freq(523.25, m + up), t, eighth * 0.85, 'square', 0.32)
  tone(freq(130.81, ROOTS[bar] + up + (pos % 2 ? 12 : 0)), t, eighth * 0.9, 'triangle', 0.55)
  if (pos % 4 === 0) kick(t)
  hat(t + (pos % 2 ? 0 : eighth / 2), pos % 2 ? 0.35 : 0.2)
  if (final) {
    // arpeggio akordu o dve oktávy vyššie, šestnástinami
    const ch = CHORDS[bar]
    tone(freq(1046.5, ch[(pos * 2) % 3] + up), t, eighth * 0.4, 'square', 0.12)
    tone(freq(1046.5, ch[(pos * 2 + 1) % 3] + up), t + eighth / 2, eighth * 0.4, 'square', 0.12)
  }
}

function tick() {
  if (!ctx || !playing) return
  const eighth = 60 / (final ? 168 : 132) / 2
  while (nextTime < ctx.currentTime + 0.15) {
    scheduleStep(step, nextTime, eighth)
    step = (step + 1) % 64
    nextTime += eighth
  }
}

const canPlay = () => isSoundOn() && !isMusicMuted() && unlocked && !document.hidden

function startLoop() {
  if (!ensureCtx()) return
  if (ctx.state === 'suspended') ctx.resume()
  if (timer) return
  nextTime = ctx.currentTime + 0.05
  timer = setInterval(tick, 25)
}

function stopLoop() {
  clearInterval(timer)
  timer = null
}

// Volá banner každú sekundu: on = beží hodinka, isFinal = 🔥 finále.
export function updateMusic(on, isFinal) {
  final = !!isFinal
  playing = !!on
  if (playing && canPlay()) startLoop()
  else stopLoop()
}

export function toggleMusicMute() {
  if (isMusicMuted()) localStorage.removeItem(MUTE_KEY)
  else localStorage.setItem(MUTE_KEY, '1')
  if (isMusicMuted()) stopLoop()
  else if (playing && canPlay()) startLoop()
  return isMusicMuted()
}

// Prvá interakcia na stránke odomkne zvuk (pravidlo prehliadačov).
function unlock() {
  unlocked = true
  if (playing && canPlay()) startLoop()
}
document.addEventListener('pointerdown', unlock, { once: true, capture: true })
document.addEventListener('keydown', unlock, { once: true, capture: true })
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopLoop()
  else if (playing && canPlay()) startLoop()
})
