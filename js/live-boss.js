// ⚔️ SPOLOČNÍ BOSSOVIA — admin ich spustí v paneli, všetci hráči ich bijú spolu.
// (Nepliesť s boss.js = Puzzle týždňa.)
//   { id, type, hp, start, end, reward: { coins, diamonds }, test }
// Životy sú spoločné: počítadlo counters/<id>.n = koľko už dostal (shared-count.js).
// Úder = nová úloha bez chyby a nápovedy: 1 / 2 / 3 podľa obtiažnosti.
//   🐉 drak       — boss šťastnej hodinky; vo 🔥 finále dvojité údery; od polovice životov zúri.
//                   Kód na limitovanú vec sa ukáže, až keď padne (happy-hour.js → h.boss).
//   👹 Temný kráľ — extra ťažký na celý víkend; 3 fázy, v každej sa oplatí iné.
// Odmenu po porážke dostane každý, kto zasiahol; koľko, závisí od počtu úderov (tiers).

import { mine, total, reached, known, contribute, claimOnce, syncIfDue } from './shared-count.js'
import { grantReward } from './promo.js'
import { getCoinReward } from './coins.js'
import { itemById } from './shop.js'
import { happyFinal } from './happy-hour.js'
import { showAchievementPopup } from './popup.js'
import { soundAchievement } from './audio.js'

export const BOSSES = {
  dragon: {
    icon: '🐉', name: 'Drak', hp: 200, reward: { coins: 100, diamonds: 10 }, item: 'icon_boss_dragon',
    won: 'Drak je porazený!', lost: 'Drak odletel… ale ešte sa vráti!',
    tiers: [{ hits: 5, share: 1, name: '🥇 drakobijec', item: true }, { hits: 1, share: 0.5, name: '🥈 pomocník' }],
    phase: part => part > 0.5
      ? { n: 1, text: 'Rieš úlohy bez chyby a zasiahni ho!' }
      : { n: 2, text: '🔥 Drak zúri! Ešte kúsok!' },
  },
  king: {
    icon: '👹', name: 'Temný kráľ', hp: 1000, reward: { coins: 300, diamonds: 25 }, item: 'icon_boss_king',
    won: 'Temný kráľ padol!', lost: 'Temný kráľ tentoraz vyhral…',
    tiers: [{ hits: 40, share: 1, name: '🥇 zlato', item: true }, { hits: 15, share: 0.5, name: '🥈 striebro' }, { hits: 1, share: 0.2, name: '🥉 bronz' }],
    phase: part => part > 2 / 3 ? { n: 1, text: '1. fáza · každá úloha bez chyby ho zasiahne' }
      : part > 1 / 3 ? { n: 2, text: '🛡️ 2. fáza: štít · matové úlohy dávajú 2×' }
      : { n: 3, text: '⚡ 3. fáza: hnev · úlohy do 30 sekúnd a Puzzle Rush dávajú 2×' },
  },
}

const DONE_MS = 15 * 60000 // ako dlho po konci svieti výsledok
let bosses = []

const $ = id => document.getElementById(id)
const msOf = t => new Date(t).getTime()
const isOn = (b, now) => now >= msOf(b.start) && now < msOf(b.end)
const hpLeft = b => Math.max(0, b.hp - total(b.id, b.test))
const dead = b => reached(b.id, b.hp, b.test)
const phaseOf = b => BOSSES[b.type].phase(hpLeft(b) / b.hp)

export const bossDamage = b => total(b.id, b.test)
export const bossDead = id => { const b = bosses.find(x => x.id === id); return !!b && dead(b) }
export const bossName = id => { const b = bosses.find(x => x.id === id); return b ? BOSSES[b.type].icon + ' ' + BOSSES[b.type].name : '' }

export function setBosses(list) {
  bosses = list.filter(b => b && b.id && BOSSES[b.type] && b.hp > 0)
  tick()
}

// Volá live-quests.js po každej novej vyriešenej úlohe.
export function hitBoss({ clean, theme, seconds, rush, rating }) {
  if (!clean) return
  const now = Date.now()
  bosses.filter(b => isOn(b, now) && hpLeft(b) > 0).forEach(b => {
    let dmg = getCoinReward(rating)
    const { n } = phaseOf(b)
    if (b.type === 'dragon' && happyFinal()) dmg *= 2
    if (b.type === 'king' && n === 2 && String(theme).includes('mate')) dmg *= 2
    if (b.type === 'king' && n === 3 && (rush || (seconds > 0 && seconds <= 30))) dmg *= 2
    contribute(b.id, dmg, b.test)
    render(now)
    showHit(b, dmg)
  })
  tick()
}

function claim(b) {
  const B = BOSSES[b.type]
  const hits = mine(b.id).hits || 0
  const tier = B.tiers.find(t => hits >= t.hits)
  if (!tier || !claimOnce(b.id)) return
  const part = v => Math.ceil((parseInt(v, 10) || 0) * tier.share)
  const r = b.reward || {}
  const got = grantReward({ coins: part(r.coins), diamonds: part(r.diamonds), items: tier.item ? [B.item] : [] },
    id => (itemById(id) || { name: id }).name)
  soundAchievement()
  showAchievementPopup({ title: '⚔️ ' + B.won, label: B.icon + ' ' + B.name + ' — ' + tier.name, desc: got.join(' · ') })
}

function tick() {
  const now = Date.now()
  bosses.forEach(b => {
    if (now < msOf(b.start)) return
    const m = mine(b.id), end = msOf(b.end)
    if (dead(b)) { if (m.n && !m.got) claim(b) }
    else if (!b.test && (now < end + DONE_MS || (m.n && !m.got))) syncIfDue(b.id, end, b.hp)
  })
  render(now)
}

// ---------- karta nad šachovnicou ----------

function fmtLeft(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60)
  if (h >= 24) return Math.floor(h / 24) + ' d ' + h % 24 + ' h'
  return h ? h + ' h ' + m + ' min' : m + ':' + String(s % 60).padStart(2, '0')
}

function tierText(b, hits) {
  const tiers = BOSSES[b.type].tiers
  const now = tiers.find(t => hits >= t.hits)
  const next = tiers.slice().reverse().find(t => hits < t.hits)
  return now.name + (next && !dead(b) ? ` · do ${next.name.split(' ')[0]} ešte ${next.hits - hits}` : '')
}

let shape = ''

function render(now) {
  const el = $('liveBoss')
  if (!el) return
  const list = bosses.filter(b => now >= msOf(b.start) && (now < msOf(b.end) || (now < msOf(b.end) + DONE_MS && known(b.id, b.test))))
  el.hidden = !list.length
  const stateOf = b => dead(b) ? 'won' : now >= msOf(b.end) ? 'lost' : 'p' + phaseOf(b).n
  const key = list.map(b => b.id + stateOf(b)).join()
  if (key !== shape) {
    shape = key
    el.innerHTML = list.map(b => {
      const B = BOSSES[b.type], st = stateOf(b)
      const over = st === 'won' || st === 'lost'
      return `<div class="lb lb-${b.type} lb-${st}">
        <div class="lb-art">${st === 'won' ? '💥' : B.icon}</div>
        <div class="lb-main">
          <div class="lb-top"><b>${over ? B[st] : B.name}</b><span class="lb-left"></span></div>
          ${over ? '' : `<div class="lb-track"><div class="lb-fill"></div><span class="lb-hp"></span></div>
          <div class="lb-text">${phaseOf(b).text}<span class="lb-x2" hidden> · 🔥 finále: údery 2×</span></div>`}
          <div class="lb-me"></div>
        </div></div>`
    }).join('')
  }
  list.forEach((b, i) => {
    const box = el.children[i], hp = hpLeft(b), m = mine(b.id)
    const fill = box.querySelector('.lb-fill')
    if (fill) {
      box.querySelector('.lb-left').textContent = '⏳ ' + fmtLeft(msOf(b.end) - now)
      fill.style.width = hp / b.hp * 100 + '%'
      box.querySelector('.lb-hp').textContent = known(b.id, b.test) ? `❤️ ${hp} / ${b.hp}` : '❤️ …'
      box.querySelector('.lb-x2').hidden = !(b.type === 'dragon' && happyFinal())
    }
    const me = m.hits ? `⚔️ Tvoje údery: ${m.hits} (−${m.n} ❤️) · ${tierText(b, m.hits)}` : fill ? '⚔️ Ešte si ho nezasiahol' : ''
    const line = box.querySelector('.lb-me')
    if (line.textContent !== me) line.textContent = me
  })
}

// „−3“ vyletí z bossa a obrázok sa zatrasie.
function showHit(b, dmg) {
  const art = document.querySelector(`#liveBoss .lb-${b.type} .lb-art`)
  if (!art) return
  art.classList.remove('hit')
  void art.offsetWidth // reštart animácie
  art.classList.add('hit')
  const s = document.createElement('span')
  s.className = 'lb-dmg'
  s.textContent = '−' + dmg
  art.appendChild(s)
  setTimeout(() => s.remove(), 1200)
}

setInterval(tick, 1000)
