// ⚔️ SPOLOČNÍ BOSSOVIA — admin ich spustí v paneli, všetci hráči ich bijú spolu.
// (Nepliesť s boss.js = Puzzle týždňa.)
//   { id, type, hp, start, end, reward: { coins, diamonds }, test }
// Životy sú spoločné: počítadlo counters/<id>.n = koľko už dostal (shared-count.js).
// Úder = nová úloha bez chyby a nápovedy: 1 / 2 / 3 podľa obtiažnosti.
//   🐉 drak       — boss šťastnej hodinky; vo 🔥 finále dvojité údery; od polovice životov zúri.
//                   Kód na limitovanú vec sa ukáže, až keď padne (happy-hour.js → h.boss).
//   👹 Temný kráľ — extra ťažký na celý víkend; 3 fázy, v každej sa oplatí iné.
//   🥶 Ľadový obor — každý 5. (neskôr každý 3.) tvoj úder prelomí ľad: 3×
//   🐰 Zlý zajac  — je rýchly: úlohy do 20 sekúnd a Puzzle Rush 2× (keď zúri 3×)
//   🐙 Kraken     — 8 chápadiel; ťažké úlohy (nad 2000) 2×
// Vo 🔥 finále hodinky sú údery dvojité pri všetkých okrem kráľa.
// Ďalšie schopnosti (rovnaké u všetkých hráčov, lebo idú podľa času):
//   🐉 💚 drak sa lieči — každých 10 min od začiatku +5 % životov (najviac +50 %)
//   👹 v štítovej fáze rozbije štít len 🔥 combo 5+ → 3×
//   🐙 🌀 vír — každých 15 min na 3 minúty sú všetky údery 2×
// Nový boss: pridaj ho sem (hit = schopnosť) a jeho ikonu do shop.js.
// Odmenu po porážke dostane každý, kto zasiahol; koľko, závisí od počtu úderov (tiers).

import { mine, total, reached, known, contribute, claimOnce, syncIfDue } from './shared-count.js'
import { grantReward } from './promo.js'
import { getCoinReward } from './coins.js'
import { itemById } from './shop.js'
import { happyFinal } from './happy-hour.js'
import { showAchievementPopup } from './popup.js'
import { soundAchievement } from './audio.js'
import { shareText } from './share.js'
import { inviteLink, isInviteReleased } from './invite.js'
import { currentCombo } from './play-bonus.js'

const isFast = (i, max) => i.rush || (i.seconds > 0 && i.seconds <= max)

// hit(úder) → násobič; úder = { n: fáza, theme, seconds, rush, rating, hits: koľký môj úder }
// len = predvolené trvanie v admin paneli
export const BOSSES = {
  dragon: {
    icon: '🐉', name: 'Drak', hp: 200, reward: { coins: 100, diamonds: 10 }, item: 'icon_boss_dragon',
    won: 'Drak je porazený!', lost: 'Drak odletel… ale ešte sa vráti!',
    tiers: [{ hits: 5, share: 1, name: '🥇 drakobijec', item: true }, { hits: 1, share: 0.5, name: '🥈 pomocník' }],
    phase: part => part > 0.5
      ? { n: 1, text: 'Rieš úlohy bez chyby a zasiahni ho!' }
      : { n: 2, text: '🔥 Drak zúri! Ešte kúsok!' },
    hit: () => 1, len: 'hour',
  },
  king: {
    icon: '👹', name: 'Temný kráľ', hp: 1000, reward: { coins: 300, diamonds: 25 }, item: 'icon_boss_king',
    won: 'Temný kráľ padol!', lost: 'Temný kráľ tentoraz vyhral…',
    tiers: [{ hits: 40, share: 1, name: '🥇 zlato', item: true }, { hits: 15, share: 0.5, name: '🥈 striebro' }, { hits: 1, share: 0.2, name: '🥉 bronz' }],
    phase: part => part > 2 / 3 ? { n: 1, text: '1. fáza · každá úloha bez chyby ho zasiahne' }
      : part > 1 / 3 ? { n: 2, text: '🛡️ 2. fáza: štít · matové úlohy 2× · 🔥 combo 5+ rozbije štít: 3×' }
      : { n: 3, text: '⚡ 3. fáza: hnev · úlohy do 30 sekúnd a Puzzle Rush dávajú 2×' },
    hit: i => i.n === 2 && i.combo >= 5 ? 3 : (i.n === 2 && String(i.theme).includes('mate')) || (i.n === 3 && isFast(i, 30)) ? 2 : 1,
    len: 'weekend',
  },
  ice: {
    icon: '🥶', name: 'Ľadový obor', hp: 600, reward: { coins: 200, diamonds: 15 }, item: 'icon_boss_ice',
    won: 'Ľadový obor sa roztopil!', lost: 'Ľadový obor odišiel do hôr…',
    tiers: [{ hits: 25, share: 1, name: '🥇 zlato', item: true }, { hits: 10, share: 0.5, name: '🥈 striebro' }, { hits: 1, share: 0.2, name: '🥉 bronz' }],
    phase: part => part > 0.5
      ? { n: 1, text: '🧊 Každý tvoj 5. úder prelomí ľad: 3×' }
      : { n: 2, text: '💦 Ľad praská! Každý tvoj 3. úder dáva 3×' },
    hit: i => i.hits % (i.n === 1 ? 5 : 3) === 0 ? 3 : 1,
    len: 'weekend',
  },
  bunny: {
    icon: '🐰', name: 'Zlý zajac', hp: 150, reward: { coins: 80, diamonds: 8 }, item: 'icon_boss_bunny',
    won: 'Zlý zajac je porazený!', lost: 'Zlý zajac ušiel do nory…',
    tiers: [{ hits: 5, share: 1, name: '🥇 lovec', item: true }, { hits: 1, share: 0.5, name: '🥈 pomocník' }],
    phase: part => part > 0.5
      ? { n: 1, text: '💨 Je rýchly! Úlohy do 20 sekúnd a Puzzle Rush dávajú 2×' }
      : { n: 2, text: '🥕 Zajac zúri! Rýchle úlohy dávajú 3×' },
    hit: i => isFast(i, 20) ? i.n + 1 : 1,
    len: 'hour',
  },
  kraken: {
    icon: '🐙', name: 'Kraken', hp: 400, reward: { coins: 150, diamonds: 12 }, item: 'icon_boss_kraken',
    won: 'Kraken je porazený!', lost: 'Kraken sa ponoril do hlbín…',
    tiers: [{ hits: 15, share: 1, name: '🥇 zlato', item: true }, { hits: 5, share: 0.5, name: '🥈 striebro' }, { hits: 1, share: 0.2, name: '🥉 bronz' }],
    phase: part => ({ n: part > 0.5 ? 1 : 2, text: `🌊 Ostáva chápadiel: ${Math.ceil(part * 8)} · ťažké úlohy (nad 2000) dávajú 2×` }),
    hit: i => i.rating > 2000 ? 2 : 1,
    len: '1440',
  },
}

const DONE_MS = 15 * 60000 // ako dlho po konci svieti výsledok
let bosses = []

const $ = id => document.getElementById(id)
const msOf = t => new Date(t).getTime()
const isOn = (b, now) => now >= msOf(b.start) && now < msOf(b.end)
// 🐉 liečenie: životy rastú s časom; keď drak padne, liečenie sa zastaví (deadAt)
const HEAL_EVERY = 10 * 60000, HEAL_PART = 0.05, HEAL_MAX = 0.5
const deadAt = JSON.parse(localStorage.getItem('bossDeadAt') || '{}') // pamätá sa, aby po obnovení drak „neožil“
function hpMax(b, now = Date.now()) {
  if (b.type !== 'dragon') return b.hp
  const until = Math.min(now, deadAt[b.id] || Infinity, msOf(b.end))
  const steps = Math.max(0, Math.floor((until - msOf(b.start)) / HEAL_EVERY))
  return b.hp + Math.min(Math.round(b.hp * HEAL_MAX), steps * Math.ceil(b.hp * HEAL_PART))
}
const hpLeft = b => Math.max(0, hpMax(b) - total(b.id, b.test))
function dead(b) {
  if (deadAt[b.id]) return true
  if (!reached(b.id, hpMax(b), b.test)) return false
  deadAt[b.id] = Date.now()
  const keys = Object.keys(deadAt)
  if (keys.length > 20) delete deadAt[keys[0]]
  localStorage.setItem('bossDeadAt', JSON.stringify(deadAt))
  return true
}
// 🐙 vír: každých 15 minút od začiatku 3 minúty dvojité údery
const VORTEX_EVERY = 15 * 60000, VORTEX_LEN = 3 * 60000
const vortexIn = (b, now) => { const t = (now - msOf(b.start)) % VORTEX_EVERY; return t < VORTEX_LEN ? 0 : VORTEX_EVERY - t }
const vortexOn = (b, now = Date.now()) => b.type === 'kraken' && now >= msOf(b.start) && vortexIn(b, now) === 0
const doubled = b => b.type !== 'king' && happyFinal()
const phaseOf = b => BOSSES[b.type].phase(hpLeft(b) / hpMax(b))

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
  // porazený boss (aj keď po obnovení stránky ešte nevieme presný stav zo servera) už údery nedostáva
  bosses.filter(b => isOn(b, now) && !dead(b) && hpLeft(b) > 0).forEach(b => {
    let dmg = getCoinReward(rating)
    dmg *= BOSSES[b.type].hit({ n: phaseOf(b).n, theme, seconds, rush, rating: parseInt(rating, 10) || 0, hits: (mine(b.id).hits || 0) + 1, combo: currentCombo() })
    if (doubled(b)) dmg *= 2
    if (vortexOn(b, now)) dmg *= 2 // 🌀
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
    else if (!b.test && (now < end + DONE_MS || (m.n && !m.got))) syncIfDue(b.id, end, hpMax(b))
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
  const textOf = b => phaseOf(b).text
  const key = list.map(b => b.id + stateOf(b) + textOf(b)).join() + isInviteReleased()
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
          <div class="lb-text">${textOf(b)}<span class="lb-x2" hidden> · 🔥 finále: údery 2×</span></div>
          ${b.type === 'dragon' || b.type === 'kraken' ? '<div class="lb-ab"></div>' : ''}`}
          <div class="lb-me"></div>
          ${over && isInviteReleased() ? `<button class="lb-share" data-lbshare="${b.id}">📤 Pochváliť sa kamarátom</button>` : ''}
        </div></div>`
    }).join('')
  }
  list.forEach((b, i) => {
    const box = el.children[i], hp = hpLeft(b), m = mine(b.id)
    const fill = box.querySelector('.lb-fill')
    if (fill) {
      box.querySelector('.lb-left').textContent = '⏳ ' + fmtLeft(msOf(b.end) - now)
      const max = hpMax(b, now)
      fill.style.width = hp / max * 100 + '%'
      box.querySelector('.lb-hp').textContent = known(b.id, b.test) ? `❤️ ${hp} / ${max}` : '❤️ …'
      const ab = box.querySelector('.lb-ab')
      if (ab) {
        let t = ''
        if (b.type === 'dragon') {
          const grow = max < b.hp + Math.round(b.hp * HEAL_MAX)
          t = grow ? `💚 Drak sa lieči: +${Math.ceil(b.hp * HEAL_PART)} ❤️ o ${fmtLeft(HEAL_EVERY - (now - msOf(b.start)) % HEAL_EVERY)} — bite ho rýchlo!` : '💚 Drak sa už viac nevylieči!'
        } else {
          t = vortexOn(b, now) ? `🌀 VÍR! Všetky údery 2× ešte ${fmtLeft(VORTEX_LEN - (now - msOf(b.start)) % VORTEX_EVERY)}` : `🌀 Vír (údery 2×) príde o ${fmtLeft(vortexIn(b, now))}`
        }
        if (ab.textContent !== t) ab.textContent = t
        ab.classList.toggle('on', vortexOn(b, now))
      }
      box.querySelector('.lb-x2').hidden = !doubled(b)
    }
    const me = m.hits ? `⚔️ Tvoje údery: ${m.hits} (−${m.n} ❤️) · ${tierText(b, m.hits)}` : fill ? '⚔️ Ešte si ho nezasiahol' : ''
    const line = box.querySelector('.lb-me')
    if (line.textContent !== me) line.textContent = me
  })
}

// 📤 výsledok bossa ako správa pre kamarátov (s mojím pozývacím odkazom)
document.addEventListener('click', e => {
  const btn = e.target.closest('[data-lbshare]')
  if (!btn) return
  const b = bosses.find(x => x.id === btn.dataset.lbshare)
  if (!b) return
  const B = BOSSES[b.type], m = mine(b.id), hits = m.hits || 0
  const tier = hits ? B.tiers.find(t => hits >= t.hits) : null
  const lines = dead(b)
    ? [`⚔️ ${B.won} ${B.icon}`, hits ? `Moje údery: ${hits} (−${m.n} ❤️)${tier ? ' · ' + tier.name : ''}` : 'Porazili sme ho spolu!', 'Pridaj sa nabudúce — rieš šachové úlohy a bojuj s nami! ♟']
    : [`${B.icon} ${B.lost}`, hits ? `Moje údery: ${hits} (−${m.n} ❤️)` : '', 'Pomôž nám nabudúce — každá vyriešená úloha je úder! ♟']
  shareText(lines.filter(Boolean).concat(inviteLink()).join('\n'), btn)
})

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
