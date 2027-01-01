// 🗓️ VÝZVA 2027 — vyrieš 2027 úloh za celý rok 2027 (1. 1. – 31. 12.).
// Počíta sa každá vyriešená úloha (live-quests.js volá yearSolve). Míľniky s odmenou;
// na konci legendárna ikona 🎆 „Rok 2027“. Karta v páse kariet, okno s postupom.
// localStorage 'year2027': { n, got: [míľniky] }

import { grantReward } from './promo.js'
import { itemById } from './shop.js'
import { showAchievementPopup } from './popup.js'
import { soundAchievement } from './audio.js'
import { launchConfetti } from './confetti.js'

export const YEAR = 2027
export const GOAL = 2027
const START = '2027-01-01T00:00:00', END = '2028-01-01T00:00:00'
export const STEPS = [
  { n: 50,   reward: { coins: 50 } },
  { n: 100,  reward: { coins: 100 } },
  { n: 250,  reward: { hints: 5, coins: 100 } },
  { n: 500,  reward: { diamonds: 15 } },
  { n: 750,  reward: { diamonds: 15, hints: 5 } },
  { n: 1000, reward: { diamonds: 25, items: ['icon_year_1000'] } },
  { n: 1500, reward: { diamonds: 30 } },
  { n: 2027, reward: { diamonds: 60, items: ['icon_year_2027'] } },
]

const $ = id => document.getElementById(id)
const ms = t => new Date(t).getTime()
const itemName = id => (itemById(id) || { name: id }).name
const load = () => ({ n: 0, got: [], ...JSON.parse(localStorage.getItem('year2027') || '{}') })
const save = v => localStorage.setItem('year2027', JSON.stringify(v))
export const isYearOn = (now = Date.now()) => now >= ms(START) && now < ms(END)
const rewardText = r => [r.coins && `🪙 ${r.coins}`, r.diamonds && `💎 ${r.diamonds}`, r.hints && `💡 ${r.hints}`,
  ...(r.items || []).map(id => `${(itemById(id) || {}).value || '🏅'} ${itemName(id)}`)].filter(Boolean).join(' + ')

export function yearSolve() {
  if (!isYearOn()) return
  const v = load()
  v.n++
  const fresh = STEPS.filter(s => v.n >= s.n && !v.got.includes(s.n))
  fresh.forEach(s => v.got.push(s.n))
  save(v)
  for (const s of fresh) {
    const got = grantReward(s.reward, itemName)
    soundAchievement()
    if (s.n >= 1000) launchConfetti(3000)
    showAchievementPopup({ title: `🗓️ Výzva 2027 — ${s.n} úloh!`, label: s.n === GOAL ? '🎆 Celá výzva splnená!' : `🎯 Ďalej: ${(STEPS.find(x => x.n > s.n) || {}).n || GOAL}`, desc: got.join(' · ') })
  }
  render()
}

function render() {
  const c = $('yearCard')
  if (!c) return
  if (!isYearOn()) { c.hidden = true; return }
  const v = load(), done = v.n >= GOAL
  const html = `<span>🗓️</span> Výzva 2027: <b>${v.n} / ${GOAL}</b> úloh ${done ? '🎆 splnená!' : ''}
    <i class="yc-mini"><i style="width:${Math.min(100, v.n / GOAL * 100)}%"></i></i>`
  c.hidden = false
  if (c.innerHTML !== html) c.innerHTML = html
  const m = $('yearModal')
  if (m && m.classList.contains('open')) m.innerHTML = modalHtml()
}

function modalHtml() {
  const v = load()
  const daysLeft = Math.max(0, Math.ceil((ms(END) - Date.now()) / 86400000))
  const perDay = daysLeft ? Math.ceil(Math.max(0, GOAL - v.n) / daysLeft) : 0
  return `
    <div class="yc-head"><h2>🗓️ Výzva 2027</h2><button class="yc-close" data-yc="close" title="Zavrieť">✕</button></div>
    <p class="yc-intro">Vyrieš <b>${GOAL} úloh</b> počas roka 2027. Počíta sa každá vyriešená úloha vo všetkých režimoch.</p>
    <div class="yc-big"><b>${v.n}</b> / ${GOAL}</div>
    <div class="yc-bar"><i style="width:${Math.min(100, v.n / GOAL * 100)}%"></i></div>
    <p class="yc-pace">${v.n >= GOAL ? '🎆 Výzva splnená! Si šachová legenda roka 2027.' : `Do konca roka ostáva ${daysLeft} dní · stačí <b>${perDay}</b> ${perDay === 1 ? 'úloha' : perDay < 5 ? 'úlohy' : 'úloh'} denne`}</p>
    <div class="yc-steps">${STEPS.map(s => `<div class="yc-step ${v.got.includes(s.n) ? 'on' : ''}"><b>${s.n}</b><span>${rewardText(s.reward)}</span><em>${v.got.includes(s.n) ? '✅' : ''}</em></div>`).join('')}</div>`
}

export function openYearChallenge() {
  $('yearModal').classList.add('open')
  $('yearBackdrop').classList.add('open')
  $('yearModal').innerHTML = modalHtml()
}

export function closeYearChallenge() {
  $('yearModal').classList.remove('open')
  $('yearBackdrop').classList.remove('open')
}

export function initYearChallenge() {
  $('yearModal').addEventListener('click', e => { if (e.target.closest('[data-yc="close"]')) closeYearChallenge() })
  render()
  setInterval(render, 60000)
}
