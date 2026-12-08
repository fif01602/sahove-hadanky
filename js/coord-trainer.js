// 🎯 TRÉNING SÚRADNÍC — ukáže sa názov políčka (napr. e4) a treba naň čo najrýchlejšie kliknúť.
// 30 sekúnd, hrá sa na rekord. Dá sa hrať za bieleho aj za čierneho (otočená doska).
// Vlastná šachovnica v okne, s hlavnou hrou sa nebije.

import { state, saveAll } from './state.js'
import { addCoins } from './coins.js'
import { soundCorrect, soundWrong, soundSolved } from './audio.js'
import { showAchievementPopup } from './popup.js'

const DURATION = 30
const FILES = 'abcdefgh'

let cBoard = null
let target = ''
let score = 0
let misses = 0
let timeLeft = 0
let timer = null
let side = 'white'

const $ = id => document.getElementById(id)

function randomSquare() {
  let sq
  do sq = FILES[Math.floor(Math.random() * 8)] + (1 + Math.floor(Math.random() * 8))
  while (sq === target)
  return sq
}

export function openCoordTrainer() {
  $('coordModal').classList.add('open')
  $('coordBackdrop').classList.add('open')
  render()
}

export function closeCoordTrainer() {
  stop(false)
  $('coordModal').classList.remove('open')
  $('coordBackdrop').classList.remove('open')
}

function render() {
  const m = $('coordModal')
  m.innerHTML = `
    <div class="mx-head">
      <h3>🎯 Tréning súradníc</h3>
      <button class="mx-close" data-coord="close">✕</button>
    </div>
    <p class="mx-intro">Klikni na políčko, ktorého názov vidíš. Máš ${DURATION} sekúnd — koľko ich stihneš?</p>
    <div class="ct-bar">
      <span id="ctTime">⏱ ${DURATION}</span>
      <span id="ctTarget" class="ct-target">—</span>
      <span id="ctScore">✅ 0</span>
    </div>
    <div class="mx-board-wrap"><div id="coordBoard"></div></div>
    <div class="btn-row mx-buttons">
      <button data-coord="side" data-side="white" class="${side === 'white' ? 'active' : ''}">⚪ Za bieleho</button>
      <button data-coord="side" data-side="black" class="${side === 'black' ? 'active' : ''}">⚫ Za čierneho</button>
      <button data-coord="start" class="mx-primary">▶ Štart</button>
    </div>
    <p class="mx-best">🏅 Rekord: <b>${state.coordBest}</b></p>
    <p id="ctResult" class="mx-result"></p>`
  const el = $('coordBoard')
  el.style.width = Math.min(360, m.clientWidth - 40) + 'px'
  cBoard = Chessboard('coordBoard', { position: {}, showNotation: false, draggable: false, orientation: side })
}

function start() {
  stop(false)
  score = 0
  misses = 0
  timeLeft = DURATION
  target = randomSquare()
  $('ctResult').textContent = ''
  $('ctScore').textContent = '✅ 0'
  $('ctTarget').textContent = target
  $('ctTime').textContent = '⏱ ' + timeLeft
  timer = setInterval(() => {
    timeLeft--
    $('ctTime').textContent = '⏱ ' + timeLeft
    if (timeLeft <= 0) stop(true)
  }, 1000)
}

function stop(finished) {
  clearInterval(timer)
  timer = null
  if (!finished) return
  $('ctTarget').textContent = '—'
  const coins = Math.floor(score / 3)
  if (coins) addCoins(coins)
  const record = score > state.coordBest
  if (record) state.coordBest = score
  saveAll()
  soundSolved()
  $('ctResult').innerHTML = `🏁 Koniec! Trafil si <b>${score}</b> políčok` + (misses ? ` (${misses} vedľa)` : '') +
    (coins ? ` · +${coins} 🪙` : '') + (record ? '<br>🏅 <b>Nový rekord!</b>' : '')
  if (record && score >= 10) showAchievementPopup({ title: '🏅 Nový osobný rekord!', label: '🎯 Tréning súradníc', desc: score + ' políčok za ' + DURATION + ' sekúnd' })
  document.querySelector('#coordModal .mx-best b').textContent = state.coordBest
}

function flash(sq, cls) {
  const el = document.querySelector('#coordBoard [data-square="' + sq + '"]')
  if (!el) return
  el.classList.add(cls)
  setTimeout(() => el.classList.remove(cls), 300)
}

function clickSquare(sq) {
  if (!timer) return
  if (sq === target) {
    score++
    soundCorrect()
    flash(sq, 'ct-hit')
    $('ctScore').textContent = '✅ ' + score
    target = randomSquare()
    $('ctTarget').textContent = target
  } else {
    misses++
    soundWrong()
    flash(sq, 'ct-miss')
  }
}

export function initCoordTrainer() {
  $('coordModal').addEventListener('click', e => {
    const sqEl = e.target.closest('#coordBoard [data-square]')
    if (sqEl) return clickSquare(sqEl.dataset.square)
    const b = e.target.closest('[data-coord]')
    if (!b) return
    const a = b.dataset.coord
    if (a === 'close') closeCoordTrainer()
    else if (a === 'start') start()
    else if (a === 'side') { stop(false); side = b.dataset.side; render() }
  })
}
