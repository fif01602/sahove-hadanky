// 🧙 TAJOMNÝ HOSŤ — občas po vyriešenej úlohe príde s ponukou (najviac 2× za deň).
// Hráč ju prijme alebo odmietne. Prijatá výzva má časový limit; splnená = odmena.
// Počíta sa každá vyriešená úloha (volá live-quests.js). Stav v localStorage 'guest'.

import { getTodayString } from './utils.js'
import { grantReward } from './promo.js'
import { itemById } from './shop.js'
import { showAchievementPopup } from './popup.js'
import { soundAchievement } from './audio.js'

const GUESTS = [
  { icon: '🧙', name: 'Čarodej Merlin' },
  { icon: '🧝', name: 'Elfka Lia' },
  { icon: '🤴', name: 'Princ Ferdo' },
  { icon: '🧛', name: 'Gróf Drakula' },
  { icon: '🦉', name: 'Múdra sova' },
]
const OFFERS = {
  speed3: { text: 'Vyrieš 3 úlohy do 5 minút', goal: 3, min: 5, reward: { diamonds: 5 } },
  five:   { text: 'Vyrieš 5 úloh do 10 minút', goal: 5, min: 10, reward: { coins: 20, diamonds: 3 } },
  clean2: { text: 'Vyrieš 2 úlohy za sebou bez chyby (10 minút)', goal: 2, min: 10, reward: { coins: 30 }, clean: true },
  fast1:  { text: 'Vyrieš 1 úlohu do 20 sekúnd (10 minút)', goal: 1, min: 10, reward: { coins: 20 }, fast: 20 },
}
const PER_DAY = 2
const CHANCE = 0.08
const MIN_SOLVES = 3 // hosť príde až po pár úlohách v ten deň

const $ = id => document.getElementById(id)
const itemName = id => (itemById(id) || { name: id }).name
const load = () => {
  const v = JSON.parse(localStorage.getItem('guest') || '{}')
  return v.day === getTodayString() ? v : { day: getTodayString(), came: 0, solves: 0, cur: null }
}
const save = v => localStorage.setItem('guest', JSON.stringify(v))
const rewardText = r => [r.coins && `🪙 ${r.coins}`, r.diamonds && `💎 ${r.diamonds}`].filter(Boolean).join(' + ')

export function guestSolve({ clean = false, seconds = 0 } = {}) {
  const v = load()
  v.solves++
  const c = v.cur
  if (c && c.state === 'go' && Date.now() < c.until) {
    const o = OFFERS[c.offer]
    if (o.clean && !clean) c.n = 0
    else if (!o.fast || (seconds > 0 && seconds <= o.fast)) c.n++
    if (c.n >= o.goal) {
      c.state = 'won'
      const got = grantReward(o.reward, itemName)
      soundAchievement()
      showAchievementPopup({ title: `${GUESTS[c.g].icon} ${GUESTS[c.g].name}: Výborne!`, label: '🧙 Výzva hosťa splnená', desc: got.join(' · ') })
    }
  } else if (!c) { // nový hosť, až keď hráč zavrie predošlého
    if (v.came < PER_DAY && v.solves >= MIN_SOLVES && Math.random() < CHANCE) {
      const keys = Object.keys(OFFERS)
      v.cur = { g: Math.floor(Math.random() * GUESTS.length), offer: keys[Math.floor(Math.random() * keys.length)], state: 'ask', n: 0 }
      v.came++
    }
  }
  save(v)
  render()
}

function act(a) {
  const v = load(), c = v.cur
  if (!c) return
  if (a === 'yes' && c.state === 'ask') { c.state = 'go'; c.until = Date.now() + OFFERS[c.offer].min * 60000 }
  else if (a === 'no' || a === 'close') v.cur = null
  save(v)
  render()
}

function fmt(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')
}

function render() {
  const el = $('guestBox')
  if (!el) return
  const v = load(), c = v.cur
  if (c && c.state === 'go' && Date.now() >= c.until) { c.state = 'lost'; save(v) }
  if (!c) { el.hidden = true; el.dataset.h = ''; return }
  const G = GUESTS[c.g], o = OFFERS[c.offer]
  let html
  if (c.state === 'ask') {
    html = `<div class="gs-who"><span class="gs-ic">${G.icon}</span><b>${G.name}</b> prišiel na návštevu!</div>
      <p>„${o.text} a dám ti <b>${rewardText(o.reward)}</b>.“</p>
      <div class="gs-btns"><button data-gs="yes">✅ Prijímam</button><button data-gs="no">Nie, ďakujem</button></div>`
  } else if (c.state === 'go') {
    html = `<div class="gs-who"><span class="gs-ic">${G.icon}</span><b>${o.text}</b></div>
      <div class="gs-row"><span>✔ ${c.n} / ${o.goal}</span><span>⏳ ${fmt(c.until - Date.now())}</span><span>${rewardText(o.reward)}</span></div>`
  } else {
    const won = c.state === 'won'
    html = `<div class="gs-who"><span class="gs-ic">${G.icon}</span><b>${won ? 'Splnené! Odmena je tvoja. 🎉' : 'Čas vypršal… nabudúce to dáš!'}</b></div>
      <div class="gs-btns"><button data-gs="close">OK</button></div>`
  }
  el.hidden = false
  el.className = 'glass gs-' + c.state
  if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html }
}

export function initGuest() {
  const el = $('guestBox')
  if (!el) return
  el.addEventListener('click', e => { const b = e.target.closest('[data-gs]'); if (b) act(b.dataset.gs) })
  render()
  setInterval(render, 1000)
}
