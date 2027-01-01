// 🩹 ZÁCHRANA SÉRIE — keď sa 🔥 séria dní preruší (a nebol zmrazovač), hráč dostane
// bonusový quest: vyrieš (dĺžka série × 5) úloh za 1 hodinu a séria sa vráti.
//  • Ponuka platí v deň, keď sa séria prerušila; hodina beží až od kliknutia „Začať“.
//  • Keď nestíhaš: +15 minút za 🪙 100 (aj opakovane, aj tesne po vypršaní v ten istý deň).
//  • Po splnení: séria = pôvodná (+ dnešný deň, ak je už splnený), zmeškané dni sa v kalendári
//    série ukážu ako ❄️.
// Počíta každá vyriešená úloha (live-quests.js volá rescueSolve). localStorage 'streakRescue':
//   { key, day, streak, from, need, n, until, state: 'offer' | 'go' | 'won' | 'lost' | 'no' }

import { state, saveAll } from './state.js'
import { getTodayString } from './utils.js'
import { spend } from './coins.js'
import { refreshStreakUi } from './day-streak.js'
import { showAchievementPopup } from './popup.js'
import { soundAchievement } from './audio.js'
import { launchConfetti } from './confetti.js'

export const PER_DAY = 5          // úloh za každý deň série
export const RESCUE_MS = 60 * 60000
export const EXTRA_MS = 15 * 60000
export const EXTRA_PRICE = 100    // 🪙

const $ = id => document.getElementById(id)
const load = () => JSON.parse(localStorage.getItem('streakRescue') || 'null')
const save = v => localStorage.setItem('streakRescue', JSON.stringify(v))
const days = n => n === 1 ? '1 deň' : n >= 2 && n <= 4 ? n + ' dni' : n + ' dní'

// Nová ponuka, keď sa séria práve prerušila (day-streak.js nastaví lostDayStreak).
function ensureOffer() {
  const v = load()
  if (state.lostDayStreak > 0 && state.lastStreakDay) {
    const key = state.lastStreakDay + ':' + state.lostDayStreak
    if (!v || v.key !== key) {
      save({ key, day: getTodayString(), streak: state.lostDayStreak, from: state.lastStreakDay, need: state.lostDayStreak * PER_DAY, n: 0, until: 0, state: 'offer' })
    }
  }
  const r = load()
  // ponuka (aj nedokončená záchrana) platí len v ten deň
  if (r && r.day !== getTodayString() && (r.state === 'offer' || r.state === 'go' || r.state === 'lost')) { r.state = 'no'; save(r) }
}

export function rescueSolve() {
  const r = load()
  if (!r || r.state !== 'go') return
  if (Date.now() >= r.until) { r.state = 'lost'; save(r); return render() }
  r.n++
  if (r.n >= r.need) return win(r)
  save(r)
  render()
}

function win(r) {
  r.state = 'won'
  save(r)
  // vrátime sériu; zmeškané dni medzi poslednou sériou a dneškom sú „zamrznuté“
  const today = getTodayString()
  const d = new Date(r.from + 'T00:00:00')
  for (;;) {
    d.setDate(d.getDate() + 1)
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    if (iso >= today) break
    if (!state.streakFrozenDays.includes(iso)) state.streakFrozenDays.push(iso)
  }
  state.streakFrozenDays = state.streakFrozenDays.slice(-60)
  state.dayStreak = r.streak + (state.lastStreakDay === today ? 1 : 0)
  if (state.lastStreakDay !== today) state.lastStreakDay = yesterday() // dnes ešte nesplnené → séria pokračuje dnešnou úlohou
  state.bestDayStreak = Math.max(state.bestDayStreak, state.dayStreak)
  state.lostDayStreak = 0
  saveAll()
  refreshStreakUi()
  soundAchievement()
  launchConfetti(3000)
  showAchievementPopup({ title: '🩹 Séria zachránená!', label: `🔥 ${days(state.dayStreak)}`, desc: `Vyriešil si ${r.need} úloh. Výborne!` })
  render()
}

function yesterday() {
  const d = new Date(); d.setDate(d.getDate() - 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function act(a) {
  const r = load()
  if (!r) return
  if (a === 'start' && r.state === 'offer') { r.state = 'go'; r.until = Date.now() + RESCUE_MS; r.n = 0 }
  else if (a === 'extra' && (r.state === 'go' || r.state === 'lost') && r.day === getTodayString()) {
    if (state.coins < EXTRA_PRICE) return flash(`Na +15 minút potrebuješ 🪙 ${EXTRA_PRICE}.`)
    spend('coins', EXTRA_PRICE)
    saveAll()
    r.until = Math.max(Date.now(), r.until) + EXTRA_MS
    r.state = 'go'
    soundAchievement()
  } else if (a === 'skip') r.state = 'no'
  else if (a === 'ok') r.state = r.state === 'won' ? 'done' : 'no'
  save(r)
  render()
}

let flashText = '', flashUntil = 0
function flash(t) { flashText = t; flashUntil = Date.now() + 3000; render() }

function fmt(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')
}

function render() {
  const el = $('rescueBanner')
  if (!el) return
  const r = load(), now = Date.now()
  if (r && r.state === 'go' && now >= r.until) { r.state = 'lost'; save(r) }
  if (!r || !['offer', 'go', 'won', 'lost'].includes(r.state) || (r.state !== 'won' && r.day !== getTodayString())) { el.hidden = true; el.dataset.h = ''; return }
  let html
  if (r.state === 'offer') html = `<span class="rs-t">🩹 Tvoja séria ${days(r.streak)} sa prerušila!</span>
      <span>Zachráň ju: vyrieš <b>${r.need} úloh</b> za <b>1 hodinu</b>. Keď nestíhaš, +15 min za 🪙 ${EXTRA_PRICE}.</span>
      <span class="rs-btns"><button data-rs="start">▶ Začať záchranu</button><button class="rs-no" data-rs="skip">Nie, ďakujem</button></span>`
  else if (r.state === 'go') {
    const left = r.until - now
    html = `<span class="rs-t">🩹 Záchrana série ${days(r.streak)}</span>
      <span class="rs-bar"><i style="width:${Math.min(100, r.n / r.need * 100)}%"></i><em>${r.n} / ${r.need} úloh</em></span>
      <span class="${left < 5 * 60000 ? 'rs-hurry' : ''}">⏳ <b>${fmt(left)}</b></span>
      <button data-rs="extra" ${state.coins < EXTRA_PRICE ? 'disabled' : ''}>+15 min · 🪙 ${EXTRA_PRICE}</button>`
  } else if (r.state === 'lost') html = `<span class="rs-t">⌛ Čas vypršal — ${r.n} / ${r.need} úloh</span>
      <span>Ešte to môžeš dotiahnuť!</span>
      <span class="rs-btns"><button data-rs="extra" ${state.coins < EXTRA_PRICE ? 'disabled' : ''}>+15 min · 🪙 ${EXTRA_PRICE}</button><button class="rs-no" data-rs="ok">Vzdať</button></span>`
  else html = `<span class="rs-t">🎉 Séria zachránená!</span><span>🔥 ${days(state.dayStreak)}</span><button data-rs="ok">Super!</button>`
  if (now < flashUntil) html += `<span class="rs-flash">${flashText}</span>`
  el.hidden = false
  el.className = 'rs-' + r.state
  if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html }
}

export function initStreakRescue() {
  ensureOffer()
  const el = $('rescueBanner')
  if (el) el.addEventListener('click', e => { const b = e.target.closest('[data-rs]'); if (b) act(b.dataset.rs) })
  render()
  setInterval(() => { ensureOffer(); render() }, 1000)
}
