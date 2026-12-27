// 🎯 NOVOROČNÉ PREDSAVZATIE 2027 (podľa dátumu, celý január)
//  • Do 15. 1. si hráč vyberie jeden cieľ; zmeniť ho môže, kým nevyrieši prvú úlohu.
//  • Každý cieľ má 3 stupne 🥉🥈🥇 — odmena sa pripíše hneď po dosiahnutí.
//  • Počíta sa od výberu do konca januára (volá live-quests.js po každej vyriešenej úlohe).
// Postup je v localStorage 'resolution': { goal, n, days: [dátumy], got }.

import { getTodayString } from './utils.js'
import { grantReward } from './promo.js'
import { itemById } from './shop.js'
import { showAchievementPopup } from './popup.js'
import { soundAchievement } from './audio.js'
import { launchConfetti } from './confetti.js'

export const RES_START = '2027-01-01T00:00:00'
export const RES_END = '2027-02-01T00:00:00'
const CHOOSE_UNTIL = '2027-01-16T00:00:00'

export const GOALS = {
  solve: { icon: '🧩', name: 'Vyriešiť úlohy', unit: 'úloh', levels: [100, 250, 500] },
  days:  { icon: '🔥', name: 'Hrať každý deň', unit: 'dní', levels: [10, 20, 28] },
  clean: { icon: '✨', name: 'Úlohy bez chyby', unit: 'bez chyby', levels: [50, 150, 300] },
}
const TIERS = [
  { icon: '🥉', reward: { coins: 100 } },
  { icon: '🥈', reward: { diamonds: 15 } },
  { icon: '🥇', reward: { diamonds: 30, items: ['icon_goal_2027'] } },
]

const $ = id => document.getElementById(id)
const ms = t => new Date(t).getTime()
const load = () => JSON.parse(localStorage.getItem('resolution') || '{}')
const save = v => localStorage.setItem('resolution', JSON.stringify(v))
const itemName = id => (itemById(id) || { name: id }).name

export const isResolutionOn = (now = Date.now()) => now >= ms(RES_START) && now < ms(RES_END)
const canChoose = () => Date.now() < ms(CHOOSE_UNTIL) && !(load().n > 0)

const progress = v => v.goal === 'days' ? (v.days || []).length : v.n || 0
const rewardText = r => [r.coins && `🪙 ${r.coins}`, r.diamonds && `💎 ${r.diamonds}`, r.items && `${(itemById(r.items[0]) || {}).value || '🎯'} ikona`].filter(Boolean).join(' + ')

export function resolutionSolve({ clean = false } = {}) {
  if (!isResolutionOn()) return
  const v = load()
  if (!v.goal) return
  if (v.goal === 'solve' || (v.goal === 'clean' && clean)) v.n = (v.n || 0) + 1
  if (v.goal === 'days') {
    const d = getTodayString()
    v.days = v.days || []
    if (!v.days.includes(d)) v.days.push(d)
    v.n = (v.n || 0) + 1 // len aby sa cieľ už nedal zmeniť
  }
  save(v)
  claim()
  render()
}

function claim() {
  const v = load(), G = GOALS[v.goal]
  if (!G) return
  const p = progress(v)
  let reach = 0
  G.levels.forEach((l, i) => { if (p >= l) reach = i + 1 })
  if (reach <= (v.got || 0)) return
  const list = []
  for (let t = (v.got || 0); t < reach; t++) list.push(...grantReward(TIERS[t].reward, itemName))
  v.got = reach
  save(v)
  soundAchievement()
  if (reach === 3) launchConfetti()
  showAchievementPopup({ title: `${TIERS[reach - 1].icon} Predsavzatie — stupeň ${reach}!`, label: `${G.icon} ${G.name}: ${G.levels[reach - 1]} ${G.unit}`, desc: list.join(' · ') })
}

// ---------- karta na hlavnej stránke + okno ----------

function cardHtml() {
  const v = load(), G = GOALS[v.goal]
  if (!G) return canChoose() ? '<span>🎯</span> Vyber si <b>novoročné predsavzatie 2027</b> →' : ''
  const p = progress(v), nextL = G.levels.find(l => p < l)
  const medal = v.got ? TIERS[v.got - 1].icon : ''
  return `<span>🎯</span> ${G.icon} ${nextL ? `${p} / ${nextL} ${G.unit}` : `${p} ${G.unit} — splnené!`} ${medal}
    <i class="rs-mini"><i style="width:${Math.min(100, p / (nextL || p || 1) * 100)}%"></i></i>`
}

function modalHtml() {
  const v = load(), G = GOALS[v.goal]
  const left = Math.max(0, Math.ceil((ms(RES_END) - Date.now()) / 86400000))
  const head = `<div class="rs-head"><h2>🎯 Predsavzatie 2027</h2><button class="rs-close" data-rs="close" title="Zavrieť">✕</button></div>`
  if (!G || (canChoose() && v.choosing)) {
    return `${head}
      <p class="rs-intro">Vyber si jeden cieľ na január. Každý má 3 stupne s odmenou — ${TIERS.map(t => `${t.icon} ${rewardText(t.reward)}`).join(' · ')}.</p>
      ${Object.entries(GOALS).map(([id, g]) => `
        <button class="rs-goal ${v.goal === id ? 'on' : ''}" data-rs="pick" data-id="${id}">
          <span class="rs-gi">${g.icon}</span><span><b>${g.name}</b><br><small>${g.levels.map((l, i) => `${TIERS[i].icon} ${l}`).join(' · ')} ${g.unit}</small></span></button>`).join('')}
      <p class="rs-note">Cieľ sa dá zmeniť, kým nevyriešiš prvú úlohu. Vybrať si môžeš do 15. 1.</p>`
  }
  const p = progress(v)
  return `${head}
    <div class="rs-big">${G.icon}</div>
    <div class="rs-title"><b>${G.name}</b> · ešte ${left} ${left === 1 ? 'deň' : left < 5 ? 'dni' : 'dní'}</div>
    ${G.levels.map((l, i) => {
      const done = (v.got || 0) > i
      return `<div class="rs-step ${done ? 'on' : ''}"><span>${TIERS[i].icon}</span>
        <div class="rs-bar"><div style="width:${Math.min(100, p / l * 100)}%"></div><em>${Math.min(p, l)} / ${l} ${G.unit}</em></div>
        <small>${done ? '✅' : rewardText(TIERS[i].reward)}</small></div>`
    }).join('')}
    ${canChoose() ? '<button class="rs-link" data-rs="change">🔄 Zmeniť cieľ</button>' : ''}`
}

function render() {
  const c = $('resCard')
  if (c) {
    const html = isResolutionOn() ? cardHtml() : ''
    c.hidden = !html
    if (html && c.innerHTML !== html) c.innerHTML = html
  }
  const m = $('resModal')
  if (m && m.classList.contains('open')) m.innerHTML = modalHtml()
}

export function openResolution() {
  if (!isResolutionOn()) return
  $('resModal').classList.add('open')
  $('resBackdrop').classList.add('open')
  render()
}

export function closeResolution() {
  $('resModal').classList.remove('open')
  $('resBackdrop').classList.remove('open')
  const v = load()
  if (v.choosing) { delete v.choosing; save(v) }
}

export function initResolution() {
  $('resModal').addEventListener('click', e => {
    const b = e.target.closest('[data-rs]')
    if (!b) return
    const a = b.dataset.rs, v = load()
    if (a === 'close') return closeResolution()
    if (a === 'change' && canChoose()) { v.choosing = true; save(v) }
    if (a === 'pick' && canChoose()) { save({ goal: b.dataset.id, n: 0, days: [], got: 0 }) }
    render()
  })
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && $('resModal').classList.contains('open')) closeResolution()
  })
  render()
  setInterval(render, 60000)
}
