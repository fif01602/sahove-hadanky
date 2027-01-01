// 🎒 DENNÁ VÝBAVA — raz za deň si hráč vyberie jeden bonus:
//   💡 2 nápovedy · 🛡️ štít comba (ak nemá plnú zásobu) · ⚡ 2× mince na 10 minút
// Karta v páse kariet, kým si nevyberie. localStorage 'dailyKit': { day, pick }

import { getTodayString } from './utils.js'
import { addHints } from './hints.js'
import { shields, addShield, SHIELD_MAX } from './play-bonus.js'
import { giftBoost } from './coin-boost.js'
import { soundAchievement } from './audio.js'

const OPTIONS = [
  { id: 'hints', icon: '💡', name: '2 nápovedy', desc: 'Pridajú sa do zásoby nápovied.' },
  { id: 'shield', icon: '🛡️', name: 'Štít comba', desc: 'Pri chybe ochráni tvoje combo (od 3).' },
  { id: 'boost', icon: '⚡', name: '2× mince na 10 min', desc: 'Začne hneď, ako si ho vyberieš.' },
]

const $ = id => document.getElementById(id)
const load = () => JSON.parse(localStorage.getItem('dailyKit') || '{}')
const pickedToday = () => load().day === getTodayString()

function render() {
  const c = $('kitCard')
  if (!c) return
  c.hidden = pickedToday()
  if (!c.hidden) c.innerHTML = '<span>🎒</span> <b>Denná výbava:</b> vyber si dnešný bonus <i>→</i>'
}

function modalHtml() {
  const picked = load()
  const opt = OPTIONS.find(o => o.id === picked.pick)
  return `
    <div class="kt-head"><h2>🎒 Denná výbava</h2><button class="kt-close" data-kt="close" title="Zavrieť">✕</button></div>
    ${pickedToday() ? `<p class="kt-done">Dnes si si vybral <b>${opt.icon} ${opt.name}</b>. Zajtra si vyberieš znova! 🙂</p>`
    : `<p class="kt-intro">Vyber si <b>jeden</b> bonus na dnes. Zajtra si vyberieš znova.</p>
      <div class="kt-opts">${OPTIONS.map(o => {
        const off = o.id === 'shield' && shields() >= SHIELD_MAX
        return `<button class="kt-opt" data-kt="pick" data-id="${o.id}" ${off ? 'disabled' : ''}>
          <span class="kt-ic">${o.icon}</span><b>${o.name}</b><small>${off ? `Máš plnú zásobu (${SHIELD_MAX}).` : o.desc}</small></button>`
      }).join('')}</div>`}`
}

function pick(id) {
  if (pickedToday()) return
  if (id === 'hints') addHints(2)
  else if (id === 'shield') { if (!addShield()) return }
  else if (id === 'boost') giftBoost(10 * 60 * 1000)
  else return
  localStorage.setItem('dailyKit', JSON.stringify({ day: getTodayString(), pick: id }))
  soundAchievement()
  $('kitModal').innerHTML = modalHtml()
  render()
}

export function openDailyKit() {
  $('kitModal').classList.add('open')
  $('kitBackdrop').classList.add('open')
  $('kitModal').innerHTML = modalHtml()
}

export function closeDailyKit() {
  $('kitModal').classList.remove('open')
  $('kitBackdrop').classList.remove('open')
}

export function initDailyKit() {
  $('kitModal').addEventListener('click', e => {
    const b = e.target.closest('[data-kt]')
    if (!b) return
    if (b.dataset.kt === 'close') closeDailyKit()
    if (b.dataset.kt === 'pick') pick(b.dataset.id)
  })
  render()
  setInterval(render, 60000) // nový deň
}
