// 📈 RATINGOVÉ MÍĽNIKY — keď hráč prvýkrát dosiahne rating 1100, 1200, 1300…,
// príde oslava (okno + konfety) a darček. Na 1200/1600/2000/2500 je medaila do profilu.
// Kto už má vysoký rating, dostane darčeky za všetky prekonané míľniky naraz.
// rating.js volá checkRatingMilestones() po každej zmene ratingu.
// localStorage 'ratingMilestones': [dosiahnuté míľniky]

import { state } from './state.js'
import { grantReward } from './promo.js'
import { itemById } from './shop.js'
import { soundAchievement } from './audio.js'
import { launchConfetti } from './confetti.js'

export const MILESTONES = [
  { r: 1100, reward: { coins: 30 } },
  { r: 1200, reward: { coins: 50, items: ['icon_rating_1200'] } },
  { r: 1300, reward: { coins: 60, hints: 3 } },
  { r: 1400, reward: { diamonds: 5 } },
  { r: 1500, reward: { diamonds: 8, hints: 5 } },
  { r: 1600, reward: { diamonds: 10, items: ['icon_rating_1600'] } },
  { r: 1800, reward: { diamonds: 15, hints: 10 } },
  { r: 2000, reward: { diamonds: 20, items: ['icon_rating_2000'] } },
  { r: 2200, reward: { diamonds: 25 } },
  { r: 2500, reward: { diamonds: 40, items: ['icon_rating_2500'] } },
]

const $ = id => document.getElementById(id)
const itemName = id => (itemById(id) || { name: id }).name
const loadGot = () => JSON.parse(localStorage.getItem('ratingMilestones') || '[]')
const best = () => Math.max(state.playerRating, ...(state.ratingHistory || []))

export const nextMilestone = () => MILESTONES.find(m => !loadGot().includes(m.r) && best() < m.r) || null

export function rewardText(r) {
  return [r.coins && `🪙 ${r.coins}`, r.diamonds && `💎 ${r.diamonds}`, r.hints && `💡 ${r.hints}`,
    ...(r.items || []).map(id => `${(itemById(id) || {}).value || '🏅'} ${itemName(id)}`)].filter(Boolean).join(' + ')
}

export function checkRatingMilestones() {
  const got = loadGot(), b = best()
  const fresh = MILESTONES.filter(m => b >= m.r && !got.includes(m.r))
  if (!fresh.length) return
  localStorage.setItem('ratingMilestones', JSON.stringify(got.concat(fresh.map(m => m.r))))
  const lines = fresh.map(m => ({ r: m.r, got: grantReward(m.reward, itemName) }))
  showCelebration(lines)
}

function showCelebration(lines) {
  const m = $('rmModal')
  if (!m) return
  const top = lines[lines.length - 1]
  const next = nextMilestone()
  m.innerHTML = `
    <div class="rm-big">📈</div>
    <h2>Rating ${top.r}!</h2>
    <p class="rm-sub">${lines.length > 1 ? `Prekonal si ${lines.length} míľniky naraz! 🎉` : 'Gratulujem, si zase o kus lepší šachista! 🎉'}</p>
    <div class="rm-list">${lines.map(l => `<div><b>${l.r}</b><span>${l.got.join(' · ') || '✅'}</span></div>`).join('')}</div>
    ${next ? `<p class="rm-next">Ďalší míľnik: <b>${next.r}</b> · ${rewardText(next.reward)}</p>` : '<p class="rm-next">👑 Všetky míľniky splnené!</p>'}
    <button class="rm-ok" data-rm="close">Super! 👍</button>`
  m.classList.add('open')
  $('rmBackdrop').classList.add('open')
  soundAchievement()
  launchConfetti(3500)
}

export function closeRatingMilestone() {
  $('rmModal').classList.remove('open')
  $('rmBackdrop').classList.remove('open')
}

// pásik do profilu
export function milestoneProfileHtml() {
  const next = nextMilestone(), got = loadGot()
  const prev = [...MILESTONES].reverse().find(m => got.includes(m.r) || best() >= m.r)
  const from = prev ? prev.r : 1000
  const medals = MILESTONES.filter(m => (m.reward.items || []).length).map(m => {
    const it = itemById(m.reward.items[0]) || {}
    return `<span class="rm-medal ${got.includes(m.r) ? 'on' : ''}" title="${m.r}">${it.value || '🏅'}<small>${m.r}</small></span>`
  }).join('')
  const bar = next
    ? `<div class="rm-bar"><i style="width:${Math.max(0, Math.min(100, (state.playerRating - from) / (next.r - from) * 100))}%"></i>
        <em>Ďalší míľnik: ${next.r} · ešte ${Math.max(0, next.r - state.playerRating)} bodov</em></div>
      <p class="rm-pnext">🎁 ${rewardText(next.reward)}</p>`
    : '<p class="rm-pnext">👑 Všetky míľniky splnené!</p>'
  return `<h3 class="pf-section">📈 Ratingové míľniky</h3><div class="rm-prof">${bar}<div class="rm-medals">${medals}</div></div>`
}

export function initRatingMilestones() {
  const m = $('rmModal')
  if (m) m.addEventListener('click', e => { if (e.target.closest('[data-rm="close"]')) closeRatingMilestone() })
  setTimeout(checkRatingMilestones, 2500) // starí hráči s vysokým ratingom dostanú darčeky hneď
}
