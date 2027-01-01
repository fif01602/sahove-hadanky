// 🎯 ŽIVÉ QUESTY — vytvára ich admin v paneli (karta Questy), hráčom sa ukážu hneď.
//   { id, kind, type, target, start, end, reward: { coins, diamonds, freezers, items }, test }
//   kind 'me'  → osobný: každý si ho plní sám
//   kind 'all' → 🌍 globálny: všetci plnia jeden spoločný pásik (Firebase counters/<id>.n);
//                odmenu dostane každý, kto pomohol aspoň jednou úlohou
// test = skúška bez prihlásenia na localhoste (počíta sa len u mňa).

import { inviteSolve } from './invite.js'
import { seasonSolve } from './season.js'
import { resolutionSolve } from './resolution.js'
import { silvesterSolve } from './silvester.js'
import { trackSolve } from './daily-track.js'
import { fasiangySolve } from './fasiangy.js'
import { guestSolve } from './guest.js'
import { yearSolve } from './year-challenge.js'
import { rescueSolve } from './streak-rescue.js'
import { mine, total, reached, contribute, claimOnce, syncIfDue } from './shared-count.js'
import { hitBoss } from './live-boss.js'
import { statSolve } from './live-stats.js'
import { grantReward } from './promo.js'
import { itemById } from './shop.js'
import { showAchievementPopup } from './popup.js'
import { soundAchievement } from './audio.js'

export const QUEST_TYPES = {
  any:   { icon: '🧩', label: n => `Vyriešte úlohy: ${n}`, me: n => `Vyrieš úlohy: ${n}`, name: 'Úlohy (všetky režimy)' },
  clean: { icon: '🎯', label: n => `Úlohy bez chyby a nápovedy: ${n}`, name: 'Bez chyby a nápovedy' },
  mate:  { icon: '💀', label: n => `Matové úlohy: ${n}`, name: 'Matové úlohy' },
  fast:  { icon: '⚡', label: n => `Úlohy do 15 sekúnd: ${n}`, name: 'Do 15 sekúnd' },
  rush:  { icon: '🏃', label: n => `Úlohy v Puzzle Rush: ${n}`, name: 'V Puzzle Rush' },
}
export const KEEP_MS = 7 * 86400000 // po konci ostane quest 7 dní, aby si každý stihol prevziať odmenu

let quests = []

const $ = id => document.getElementById(id)
const msOf = t => new Date(t).getTime()
const isOn = (q, now) => now >= msOf(q.start) && now < msOf(q.end)

export const questText = q => {
  const t = QUEST_TYPES[q.type]
  return t.icon + ' ' + (q.kind === 'me' && t.me ? t.me : t.label)(q.target)
}

const local = q => q.kind === 'me' || !!q.test // počíta sa len u mňa
export const questCount = q => total(q.id, local(q))
const done = q => reached(q.id, q.target, local(q))

export function setQuests(list) {
  quests = list.filter(q => q && q.id && QUEST_TYPES[q.type] && q.target > 0)
  tick()
}

// Volá puzzle.js po vyriešení úlohy (každá úloha sa ráta len prvýkrát).
export function liveQuestSolve({ clean = false, theme = '', seconds = 0, rush = false, rating = 0 } = {}) {
  statSolve() // 📊 anonymný počet úloh
  inviteSolve() // 🤝 nový hráč z pozvánky
  seasonSolve({ clean }) // 🌟 sezónny pass
  resolutionSolve({ clean }) // 🎯 novoročné predsavzatie
  silvesterSolve() // 🎆 spoločný silvestrovský ohňostroj
  trackSolve() // 🛤️ denný track
  fasiangySolve({ clean }) // 🎭 Fašiangy
  guestSolve({ clean, seconds }) // 🧙 tajomný hosť
  yearSolve() // 🗓️ výzva 2027
  rescueSolve() // 🩹 záchrana série
  hitBoss({ clean, theme, seconds, rush, rating }) // ⚔️ drak / Temný kráľ
  const now = Date.now()
  const did = {
    any: true,
    clean,
    mate: String(theme).includes('mate'),
    fast: clean && seconds > 0 && seconds <= 15,
    rush,
  }
  // splnený quest sa už nedá dobehnúť dodatočne
  quests.filter(q => isOn(q, now) && did[q.type] && !done(q)).forEach(q => contribute(q.id, 1, local(q)))
  tick()
}

function claim(q) {
  if (!claimOnce(q.id)) return
  const got = grantReward(q.reward, id => (itemById(id) || { name: id }).name)
  soundAchievement()
  showAchievementPopup({
    title: q.week ? '🎯 Cieľ týždňa splnený — spolu sme to dokázali!' : q.kind === 'all' ? '🌍 Spolu sme to dokázali!' : '🎯 Špeciálny quest splnený!',
    label: questText(q),
    desc: got.join(' · ') || 'Všetko z odmeny už máš',
  })
}

function tick() {
  const now = Date.now()
  quests.forEach(q => {
    if (now < msOf(q.start)) return
    const m = mine(q.id), end = msOf(q.end)
    if (done(q)) { if (m.n && !m.got) claim(q) }
    else if (!local(q) && (now < end || (m.n && !m.got))) syncIfDue(q.id, end, q.target)
  })
  render(now)
}

function fmtLeft(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60)
  if (h >= 24) return Math.floor(h / 24) + ' d ' + h % 24 + ' h'
  return h ? h + ' h ' + m + ' min' : m + ':' + String(s % 60).padStart(2, '0')
}

const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

function rewardHtml(r = {}) {
  const out = []
  if (r.coins) out.push('🪙 ' + parseInt(r.coins, 10))
  if (r.diamonds) out.push('💎 ' + parseInt(r.diamonds, 10))
  if (r.freezers) out.push('❄️ ' + parseInt(r.freezers, 10))
  ;(r.items || []).forEach(id => { const it = itemById(id); if (it) out.push('🎁 ' + esc(it.name)) })
  return out.join(' · ')
}

let shape = ''
function render(now) {
  const el = $('liveQuests')
  if (!el) return
  // splnený quest zmizne; globálny, ktorý je plný, zmizne aj tým, čo nepomohli
  const list = quests.filter(q => isOn(q, now) && !mine(q.id).got && questCount(q) < q.target)
  el.hidden = !list.length
  const key = list.map(q => q.id).join()
  if (key !== shape) {
    shape = key
    el.innerHTML = list.map(q => `
      <div class="lq ${q.kind === 'all' ? 'lq-all' : ''}" data-q="${esc(q.id)}">
        <div class="lq-top"><b>${q.week ? '🎯 Cieľ týždňa' : q.kind === 'all' ? '🌍 Spoločný quest' : '🎯 Špeciálny quest'}</b><span class="lq-left"></span></div>
        <div class="lq-text">${esc(questText(q))}</div>
        <div class="lq-track"><div class="lq-fill"></div></div>
        <div class="lq-bottom"><span class="lq-n"></span><span>${rewardHtml(q.reward)}</span></div>
      </div>`).join('')
  }
  list.forEach((q, i) => {
    const box = el.children[i]
    const n = questCount(q)
    box.querySelector('.lq-left').textContent = '⏳ ' + fmtLeft(msOf(q.end) - now)
    box.querySelector('.lq-fill').style.width = Math.min(100, n / q.target * 100) + '%'
    box.querySelector('.lq-n').textContent = n + ' / ' + q.target + (q.kind === 'all' ? ' · ty: ' + mine(q.id).n : '')
  })
}

setInterval(tick, 1000)
