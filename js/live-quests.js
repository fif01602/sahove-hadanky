// 🎯 ŽIVÉ QUESTY — vytvára ich admin v paneli (karta Questy), hráčom sa ukážu hneď.
//   { id, kind, type, target, start, end, reward: { coins, diamonds, freezers, items }, test }
//   kind 'me'  → osobný: každý si ho plní sám
//   kind 'all' → 🌍 globálny: všetci plnia jeden spoločný pásik (Firebase counters/<id>.n);
//                odmenu dostane každý, kto pomohol aspoň jednou úlohou
// Úsporne kvôli limitom: príspevky sa posielajú spolu raz za minútu a raz za minútu
// sa načíta stav (len keď je appka na obrazovke).
// test = skúška bez prihlásenia na localhoste (počíta sa len u mňa).

import { addCount, getCount } from './firebase.js'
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

const SYNC_MS = 60 * 1000
const MAX_STEP = 30 // najviac naraz — rovnaký limit je v pravidlách Firebase
const KEY = 'liveQuests' // { id: { n: moje, pend: ešte neodoslané, got: odmena prevzatá } }

let quests = []
const counts = {}   // posledný známy stav globálnych questov
const lastSync = {}
const syncing = new Set()

const $ = id => document.getElementById(id)
const msOf = t => new Date(t).getTime()
const load = () => JSON.parse(localStorage.getItem(KEY) || '{}')
const mineOf = (all, id) => all[id] || { n: 0, pend: 0, got: false }
const isOn = (q, now) => now >= msOf(q.start) && now < msOf(q.end)

function update(id, fn) {
  const all = load()
  const m = mineOf(all, id)
  fn(m)
  all[id] = m
  const keys = Object.keys(all)
  if (keys.length > 40) delete all[keys[0]]
  localStorage.setItem(KEY, JSON.stringify(all))
  return m
}

export const questText = q => {
  const t = QUEST_TYPES[q.type]
  return t.icon + ' ' + (q.kind === 'me' && t.me ? t.me : t.label)(q.target)
}

// Spoločný stav = čo vie server + moje ešte neodoslané.
export function questCount(q) {
  const m = mineOf(load(), q.id)
  return q.kind === 'me' || q.test ? m.n : (counts[q.id] || 0) + m.pend
}

export function setQuests(list) {
  quests = list.filter(q => q && q.id && QUEST_TYPES[q.type] && q.target > 0)
  tick()
}

// Volá puzzle.js po vyriešení úlohy (každá úloha sa ráta len prvýkrát).
export function liveQuestSolve({ clean = false, theme = '', seconds = 0, rush = false } = {}) {
  const now = Date.now()
  const did = {
    any: true,
    clean,
    mate: String(theme).includes('mate'),
    fast: clean && seconds > 0 && seconds <= 15,
    rush,
  }
  // už naplnený globálny quest sa nedá dobehnúť dodatočne
  quests.filter(q => isOn(q, now) && did[q.type] && !(q.kind === 'all' && !q.test && (counts[q.id] || 0) >= q.target)).forEach(q => update(q.id, m => {
    if (m.got) return
    m.n++
    if (q.kind === 'all' && !q.test) m.pend++
  }))
  tick()
}

async function sync(q) {
  if (syncing.has(q.id)) return
  syncing.add(q.id)
  lastSync[q.id] = Date.now()
  try {
    const step = Math.min(MAX_STEP, mineOf(load(), q.id).pend)
    if (step) {
      await addCount(q.id, step)
      update(q.id, m => { m.pend = Math.max(0, m.pend - step) })
      counts[q.id] = (counts[q.id] || 0) + step
    }
    counts[q.id] = await getCount(q.id)
  } catch { /* offline alebo limit — skúsi sa o minútu */ }
  syncing.delete(q.id)
  tick()
}

function claim(q) {
  let first = false
  update(q.id, m => { first = !m.got; m.got = true })
  if (!first) return
  const got = grantReward(q.reward, id => (itemById(id) || { name: id }).name)
  soundAchievement()
  showAchievementPopup({
    title: q.kind === 'all' ? '🌍 Spolu sme to dokázali!' : '🎯 Špeciálny quest splnený!',
    label: questText(q),
    desc: got.join(' · ') || 'Všetko z odmeny už máš',
  })
}

function tick() {
  const now = Date.now()
  const all = load()
  quests.forEach(q => {
    const m = mineOf(all, q.id)
    if (m.got || now < msOf(q.start)) return
    if (m.n && questCount(q) >= q.target && (q.kind === 'me' || q.test || (counts[q.id] || 0) >= q.target)) return claim(q)
    if (q.kind !== 'all' || q.test || document.hidden) return
    // beží → raz za minútu; po konci stačí zistiť výsledok (a len ak som pomohol)
    const full = (counts[q.id] || 0) >= q.target
    const end = msOf(q.end)
    const due = !lastSync[q.id] || (now - lastSync[q.id] >= SYNC_MS && (now < end + 3 * SYNC_MS))
    if (due && !full && (now < end || m.n)) sync(q)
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
  const all = load()
  // splnený quest zmizne; globálny, ktorý je plný, zmizne aj tým, čo nepomohli
  const list = quests.filter(q => isOn(q, now) && !mineOf(all, q.id).got && questCount(q) < q.target)
  el.hidden = !list.length
  const key = list.map(q => q.id).join()
  if (key !== shape) {
    shape = key
    el.innerHTML = list.map(q => `
      <div class="lq ${q.kind === 'all' ? 'lq-all' : ''}" data-q="${esc(q.id)}">
        <div class="lq-top"><b>${q.kind === 'all' ? '🌍 Spoločný quest' : '🎯 Špeciálny quest'}</b><span class="lq-left"></span></div>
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
    box.querySelector('.lq-n').textContent = n + ' / ' + q.target + (q.kind === 'all' ? ' · ty: ' + mineOf(all, q.id).n : '')
  })
}

setInterval(tick, 1000)
