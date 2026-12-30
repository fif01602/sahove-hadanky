// 🛤️ DENNÝ TRACK — 15 levelov, každý deň o polnoci od nuly.
//  • 1 level = 3 vyriešené úlohy (boost/hodinka „🛤️ rýchlejší track“ násobí body).
//  • Každý level dá malú odmenu (3., 8. a 13. level 💡 nápovedy); na 5., 10. a 15. leveli je truhlica 🟫 ⬜ 🟨,
//    ktorá sa otvorí kliknutím. Neotvorená truhlica sa pripíše pri ďalšom dni sama.
//  • Pásik s 15 políčkami je vpravo dole (na úzkej obrazovke pod šachovnicou).
// Skryté, kým nevyjde update 'track' (releases.js). Volá live-quests.js po každej úlohe.
// localStorage 'dailyTrack': { day, p, got, chests: { 5: 'open'|'ready', ... } }

import { getTodayString } from './utils.js'
import { state } from './state.js'
import { grantReward } from './promo.js'
import { itemById } from './shop.js'
import { showAchievementPopup } from './popup.js'
import { soundAchievement } from './audio.js'
import { launchConfetti } from './confetti.js'
import { onRelease, isReleased } from './releases.js'
import { happyMult, times } from './happy-hour.js'

export const TRACK_RELEASE = 'track'
export const TRACK_ICON = 'icon_track_gold'
const LEVELS = 15
const PER = 3 // bodov (úloh) na level

// odmena za level; null = truhlica
const REWARDS = [
  { coins: 5 }, { coins: 5 }, { hints: 1 }, { coins: 8 }, null,
  { coins: 10 }, { diamonds: 1 }, { hints: 2 }, { coins: 12 }, null,
  { coins: 12 }, { diamonds: 1 }, { hints: 2 }, { coins: 15 }, null,
]
const CHESTS = {
  5:  { icon: '🟫', name: 'Drevená truhlica',    cls: 'wood' },
  10: { icon: '⬜', name: 'Strieborná truhlica', cls: 'silver' },
  15: { icon: '🟨', name: 'Zlatá truhlica',      cls: 'gold' },
}

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1))
function chestReward(lv) {
  if (lv === 5) return { coins: rnd(10, 20) }
  if (lv === 10) return { coins: rnd(20, 35), diamonds: rnd(1, 2) }
  const r = { coins: rnd(40, 60), diamonds: 3 }
  if (Math.random() < 0.05) {
    if (itemById(TRACK_ICON) && !ownsIcon()) r.items = [TRACK_ICON]
    else r.diamonds += 5
  }
  return r
}
const ownsIcon = () => state.ownedItems.includes(TRACK_ICON)

const $ = id => document.getElementById(id)
const itemName = id => (itemById(id) || { name: id }).name
const save = v => localStorage.setItem('dailyTrack', JSON.stringify(v))

// Načíta dnešný track; ak je nový deň, včerajšie neotvorené truhlice sa pripíšu.
function load() {
  const v = JSON.parse(localStorage.getItem('dailyTrack') || '{}')
  const today = getTodayString()
  if (v.day === today) return v
  const left = Object.entries(v.chests || {}).filter(([, s]) => s === 'ready').map(([lv]) => +lv)
  const fresh = { day: today, p: 0, got: 0, chests: {} }
  save(fresh)
  if (left.length && isReleased(TRACK_RELEASE)) {
    const got = left.flatMap(lv => grantReward(chestReward(lv), itemName))
    setTimeout(() => showAchievementPopup({ title: '🛤️ Včerajšie truhlice', label: '🎁 Pripísali sa ti samé', desc: got.join(' · ') }), 1500)
  }
  return fresh
}

const level = v => Math.min(LEVELS, Math.floor(v.p / PER))

export function trackSolve() {
  if (!isReleased(TRACK_RELEASE)) return
  const v = load()
  if (level(v) >= LEVELS) return
  v.p += Math.max(1, times(1, happyMult('track')))
  const lv = level(v)
  const got = []
  for (let l = v.got + 1; l <= lv; l++) {
    if (REWARDS[l - 1]) got.push(...grantReward(REWARDS[l - 1], itemName))
    else v.chests[l] = 'ready'
  }
  const was = v.got
  v.got = lv
  save(v)
  if (lv > was) {
    soundAchievement()
    const chest = CHESTS[lv] && v.chests[lv] === 'ready'
    showAchievementPopup({
      title: `🛤️ Denný track — level ${lv}!`,
      label: chest ? `${CHESTS[lv].icon} ${CHESTS[lv].name} — klikni na ňu` : `🛤️ Level ${lv} / ${LEVELS}`,
      desc: got.join(' · ') || (chest ? 'Otvor ju vpravo dole 👉' : ''),
    })
  }
  render()
}

function openChest(lv) {
  const v = load()
  if (v.chests[lv] !== 'ready') return
  v.chests[lv] = 'open'
  save(v)
  const got = grantReward(chestReward(lv), itemName)
  const c = CHESTS[lv]
  const m = $('trackModal')
  m.innerHTML = `<div class="tk-open ${c.cls}">
      <div class="tk-chest">${c.icon}<i></i></div>
      <h2>${c.name}</h2>
      <div class="tk-got">${got.map(g => `<span>${g}</span>`).join('')}</div>
      <button class="tk-ok" data-tk="close">Super! 👍</button>
    </div>`
  m.classList.add('open')
  $('trackBackdrop').classList.add('open')
  soundAchievement()
  if (lv === 15) launchConfetti()
  render()
}

export function closeTrack() {
  $('trackModal').classList.remove('open')
  $('trackBackdrop').classList.remove('open')
}

function render() {
  const el = $('trackBar')
  if (!el || !isReleased(TRACK_RELEASE)) return
  const v = load(), lv = level(v)
  const inLevel = v.p - lv * PER
  const cells = Array.from({ length: LEVELS }, (_, i) => {
    const n = i + 1, c = CHESTS[n]
    const done = n <= lv
    const fill = !done && n === lv + 1 ? inLevel / PER * 100 : 0
    const st = c ? v.chests[n] : ''
    return `<button class="tk-cell ${done ? 'done' : ''} ${c ? 'chest ' + c.cls : ''} ${st === 'ready' ? 'ready' : ''} ${st === 'open' ? 'opened' : ''}"
      ${st === 'ready' ? `data-tk="chest" data-lv="${n}" title="Otvoriť: ${c.name}"` : `tabindex="-1" title="Level ${n}"`}>
      ${fill ? `<i style="width:${fill}%"></i>` : ''}${c ? `<b>${st === 'open' ? '✔' : c.icon}</b>` : ''}</button>`
  }).join('')
  const info = lv >= LEVELS ? '🏁 Hotovo na dnes! Zajtra nový track.'
    : `Level ${lv} / ${LEVELS} · ešte ${PER - inLevel} ${PER - inLevel === 1 ? 'úloha' : 'úlohy'}`
  const fast = happyMult('track') > 1 ? ' <em>⚡ rýchlejší</em>' : ''
  el.innerHTML = `<div class="tk-info">🛤️ ${info}${fast}</div><div class="tk-cells">${cells}</div>`
  el.hidden = false
}

export function initTrack() {
  const el = $('trackBar')
  if (!el) return
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-tk="chest"]')
    if (b) openChest(+b.dataset.lv)
  })
  $('trackModal').addEventListener('click', e => { if (e.target.closest('[data-tk="close"]')) closeTrack() })
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('trackModal').classList.contains('open')) closeTrack() })
  onRelease(TRACK_RELEASE, render)
  setInterval(render, 30000) // nový deň, začiatok boostu
}
