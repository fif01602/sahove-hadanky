// 🏁 ŽIVÉ PRETEKY — admin spustí v paneli (karta 🏁 Preteky) jednu úlohu pre všetkých.
//   { id, fen, moves, rating, theme, start, end, prizes: [💎 1., 💎 2., 💎 3.], rest: 🪙 ostatní, test }
// Kto ju vyrieši prvý, druhý, tretí… dostane odmenu podľa poradia. Poradie sa zistí zo
// spoločného počítadla counters/<id> (vytvorí ho admin panel): po vyriešení +1 a prečítať.
// Bez mien — vidno len „Si 2.!“ a koľko hráčov už úlohu vyriešilo.
// puzzle.js volá raceSolved() po každom vyriešení v bežnom režime.

import { state, saveAll } from './state.js'
import { game, board } from './game-instance.js'
import { removeHighlights, updateTurn, updateRating, startTimer } from './puzzle.js'
import { addCount, getCount } from './firebase.js'
import { grantReward } from './promo.js'
import { itemById } from './shop.js'
import { showAchievementPopup } from './popup.js'
import { soundAchievement } from './audio.js'
import { launchConfetti } from './confetti.js'

const AFTER_MS = 3 * 60 * 1000 // po konci ešte 3 minúty výsledok
const POLL_MS = 20 * 1000
const PLACE = ['🥇', '🥈', '🥉']

let races = []
let counts = {}  // id → koľko hráčov už vyriešilo (zo servera)
let lastPoll = 0
const $ = id => document.getElementById(id)
const msOf = t => new Date(t).getTime()
const itemName = id => (itemById(id) || { name: id }).name
const mineAll = () => JSON.parse(localStorage.getItem('races') || '{}')
const mine = id => mineAll()[id] || null
function setMine(id, v) {
  const all = mineAll()
  all[id] = v
  const keys = Object.keys(all)
  if (keys.length > 30) delete all[keys[0]]
  localStorage.setItem('races', JSON.stringify(all))
}

export function setRaces(list) {
  races = (list || []).filter(r => r && r.id && r.fen && Array.isArray(r.moves) && r.start && r.end)
  render()
}

const current = (now = Date.now()) => races.find(r => now >= msOf(r.start) && now < msOf(r.end) + AFTER_MS)
const busyMode = () => state.puzzleRushMode || state.blunderMode || state.aiMode || state.bossMode ||
  state.mastersMode || state.dailyChallengeMode || state.trainingMode

function fmt(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')
}

export function playRace() {
  const r = current()
  if (!r || Date.now() >= msOf(r.end)) return
  if (busyMode()) { $('status').innerHTML = '🏁 Na preteky najprv ukonči aktuálny režim (Rush, denná výzva…).'; return }
  state.currentPuzzle = { fen: r.fen, moves: r.moves, rating: r.rating, theme: r.theme || '' }
  state.currentMoveIndex = 0
  state.hintUsedThisPuzzle = false
  state.hintTaken = false
  state.mistakeTaken = false
  state.solutionShown = false
  state.puzzleSolved = false
  game.load(r.fen)
  board.orientation(game.turn() === 'w' ? 'white' : 'black')
  board.position(game.fen(), true)
  removeHighlights()
  $('status').innerHTML = '🏁 <b>Živé preteky!</b> Vyrieš úlohu čo najrýchlejšie.'
  $('refreshBtn').style.display = 'none'
  $('solutionBtn').style.display = 'none'
  updateTurn()
  updateRating()
  startTimer()
  window.scrollTo({ top: $('board').getBoundingClientRect().top + window.scrollY - 120, behavior: 'smooth' })
}

// Po vyriešení úlohy (bežný režim). Ak je to pretekárska úloha, zistí poradie a dá odmenu.
export async function raceSolved() {
  const r = current()
  if (!r || !state.currentPuzzle || state.currentPuzzle.fen !== r.fen) return
  if (Date.now() >= msOf(r.end) || mine(r.id)) return
  setMine(r.id, { place: 0, sec: state.timer })
  let place = 1
  if (!r.test) {
    try {
      await addCount(r.id, 1)
      place = Math.max(1, await getCount(r.id))
      counts[r.id] = place
    } catch { place = 0 } // offline → odmena ako „ostatní“
  }
  const reward = place >= 1 && place <= 3 && r.prizes[place - 1] ? { diamonds: r.prizes[place - 1] } : { coins: r.rest || 0 }
  const got = grantReward(reward, itemName)
  setMine(r.id, { place, sec: state.timer })
  saveAll()
  soundAchievement()
  if (place === 1) launchConfetti(3000)
  showAchievementPopup({
    title: place ? `🏁 Preteky: si ${place}.! ${PLACE[place - 1] || ''}` : '🏁 Preteky dokončené!',
    label: `⏱️ ${state.timer} s`,
    desc: got.join(' · ') || 'Výborne!',
  })
  render()
}

async function poll(r) {
  if (r.test || document.hidden || Date.now() - lastPoll < POLL_MS) return
  lastPoll = Date.now()
  try { counts[r.id] = await getCount(r.id) } catch {}
}

function render() {
  const el = $('raceBanner')
  if (!el) return
  const now = Date.now(), r = current(now)
  if (!r) { el.hidden = true; el.dataset.h = ''; return }
  poll(r)
  const m = mine(r.id), n = counts[r.id] || 0, on = now < msOf(r.end)
  const prizes = r.prizes.map((d, i) => d ? `${PLACE[i]} 💎 ${d}` : '').filter(Boolean).join(' · ')
  let html
  if (m && m.place) html = `<span class="rc-t">🏁 Preteky</span><span>Si <b>${m.place}.</b> ${PLACE[m.place - 1] || ''} · ⏱️ ${m.sec} s · vyriešilo už <b>${Math.max(n, m.place)}</b></span>${on ? `<small>do konca ${fmt(msOf(r.end) - now)}</small>` : '<small>skončili</small>'}`
  else if (m) html = `<span class="rc-t">🏁 Preteky</span><span>✅ Vyriešené!</span>`
  else if (on) html = `<span class="rc-t">🏁 Živé preteky!</span><span>Jedna úloha pre všetkých · ${prizes}${r.rest ? ` · ostatní 🪙 ${r.rest}` : ''}</span>
      <span>⏳ <b>${fmt(msOf(r.end) - now)}</b> · vyriešilo <b>${n}</b></span><button data-action="playRace">▶ Pretekať</button>`
  else html = `<span class="rc-t">🏁 Preteky skončili</span><span>Úlohu vyriešilo <b>${n}</b> ${n === 1 ? 'hráč' : n >= 2 && n <= 4 ? 'hráči' : 'hráčov'}.</span>`
  el.hidden = false
  if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html }
}

export function initRace() {
  setInterval(render, 1000)
}
