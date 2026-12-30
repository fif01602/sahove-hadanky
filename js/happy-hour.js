// 🎉 ŠŤASTNÁ HODINKA — dočasné bonusy, darčeky a oznamy pre všetkých hráčov.
// Hodinky prichádzajú naživo z Firebase (firebase.js) — admin ich uloží v admin
// paneli a hráčom sa ukážu do pár sekúnd. Súbor happy-hour.json je záloha, keď
// Firebase nejde, a na localhoste slúži na skúšanie len na tomto počítači.
// Okrem toho sú pravidelné hodinky každý týždeň (REGULAR: piatok a nedeľa).
//
// Jedna hodinka:
//   { start, end, bonuses: [...], mult: 2|3|5|10, gift: { coins, diamonds, event }, msg }
// msg môže mať viac riadkov — každý riadok = jedna správa; v banneri sa ukážu po rade,
// každá 10 s a len RAZ (počíta sa pre hráča od chvíle, keď ich prvýkrát uvidí).
// Bonusy:
//   coins    → N× mince za úlohy
//   event    → N× mena aktuálneho eventu (🎁 / 💝 / ⭐ passu)
//   cards    → N× šanca na kartu do albumu
//   diamonds → N× získané diamanty
//   sale     → −50 % na veci v bežnom obchode (za 🪙 a 💎)
//   tickets  → pri štarte sa doplnia lístky na minihry eventov
// gift = darček, ktorý každý dostane raz (keď počas hodinky otvorí appku).
// Hodinka bez bonusov a darčeka, len so správou = 📢 oznam pre hráčov.
// code + codeItem = kód na limitovanú vec; ukáže sa ako posledná správa (ostane do konca hodinky)
//   a uplatniť sa dá len kým hodinka beží (promo.js → findHappyCode).
// final: true = „🔥 Finále“ — nadväzuje na predchádzajúcu časť s vyšším násobičom
// (admin panel ju vytvorí automaticky z jednej hodinky).

import { state, saveAll } from './state.js'
import { itemById } from './shop.js'
import { updateMusic, toggleMusicMute, isMusicMuted } from './hh-music.js'
import { setReleaseTimes, releaseName } from './releases.js'
import { setMessages } from './live-messages.js'
import { setQuests } from './live-quests.js'
import { setBosses, bossDead, bossName } from './live-boss.js'
import { setBoosts, liveBoost } from './live-boosts.js'
import { setSeasons } from './season.js'
import { setTimers } from './live-timers.js'
import { setRaces } from './live-race.js'
import { setNews } from './news.js'
import { setStatsUntil } from './live-stats.js'
import { watchLive } from './firebase.js'

export const BONUSES = {
  coins:    { icon: '🪙', label: m => `${m}× mince` },
  event:    { icon: '🎁', label: m => `${m}× eventová mena` },
  cards:    { icon: '🃏', label: m => `${m}× šanca na kartu` },
  diamonds: { icon: '💎', label: m => `${m}× diamanty` },
  sale:     { icon: '🏷️', label: () => '−50 % v obchode' },
  tickets:  { icon: '🎟️', label: () => 'lístky zadarmo' },
  track:    { icon: '🛤️', label: m => `${m}× rýchlejší denný track` },
}
export const MULTS = [2, 3, 5, 10]
export const SALE = 0.5

// Pravidelné hodinky (miestny čas; weekday: 0 = nedeľa … 6 = sobota)
const REGULAR = [
  { weekday: 5, fromHour: 18, toHour: 19, bonuses: ['coins', 'event'], mult: 2, msg: 'Piatková šťastná hodinka' },
  { weekday: 0, fromHour: 18, toHour: 19, bonuses: ['coins', 'event'], mult: 2, msg: 'Nedeľná šťastná hodinka' },
]

const POLL_MS = 60 * 1000
const MSG_MS = 10 * 1000   // jedna správa svieti 10 sekúnd, potom príde ďalšia
const SOON_MS = 60 * 60 * 1000 // ohlásiť hodinku hodinu vopred

let remote = []      // hodinky, ktoré práve platia (Firebase, inak happy-hour.json)
let remoteReleases = {} // 🚀 { idUpdatu: čas vydania } — viď releases.js
let cloudReady = false // už prišla odpoveď z Firebase?
let cloud = null     // { hours, releases } z Firebase; null = nepripojené alebo prázdne
let file = { hours: [], releases: {}, messages: [], codes: [], quests: [], bosses: [], boosts: [], seasons: [], timers: [], races: [], news: [] } // happy-hour.json
const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1'
let giftNote = ''    // čo hráč práve dostal (ukáže sa v banneri)
let tick = null

const $ = id => document.getElementById(id)

// ---------- dáta ----------

const clean = data => ({
  hours: Array.isArray(data.hours) ? data.hours.filter(h => h && h.start && h.end) : [],
  releases: data.releases && typeof data.releases === 'object' ? data.releases : {},
  messages: Array.isArray(data.messages) ? data.messages : [],
  codes: Array.isArray(data.codes) ? data.codes : [],
  quests: Array.isArray(data.quests) ? data.quests : [],
  bosses: Array.isArray(data.bosses) ? data.bosses : [],
  boosts: Array.isArray(data.boosts) ? data.boosts : [],
  seasons: Array.isArray(data.seasons) ? data.seasons.filter(x => x && x.id && x.start && x.end) : [],
  timers: Array.isArray(data.timers) ? data.timers.filter(x => x && x.id && x.at) : [],
  races: Array.isArray(data.races) ? data.races.filter(x => x && x.id && x.fen) : [],
  news: Array.isArray(data.news) ? data.news.filter(x => x && x.id && x.at) : [],
  statsUntil: String(data.statsUntil || ''), // 📊 dokedy sú pripravené počítadlá (live-stats.js)
})

// Firebase má prednosť; na localhoste sa pridajú aj skúšobné hodinky zo súboru.
const both = key => !cloud ? file[key] : isLocal ? cloud[key].concat(file[key]) : cloud[key]

function apply() {
  remote = both('hours')
  setMessages(both('messages'))
  setQuests(both('quests'))
  setBosses(both('bosses'))
  setBoosts(both('boosts'))
  setSeasons(both('seasons'))
  setTimers(both('timers'))
  setRaces(both('races'))
  setNews(both('news'))
  if (cloud) setStatsUntil(cloud.statsUntil)
  remoteReleases = { ...file.releases, ...(cloud ? cloud.releases : {}) }
  setReleaseTimes(remoteReleases)
}

async function load() {
  try {
    const res = await fetch('happy-hour.json?t=' + Date.now(), { cache: 'no-store' })
    if (!res.ok) return
    file = clean(await res.json())
    apply()
  } catch { /* offline alebo súbor chýba — nevadí */ }
}

// Najbližší termín každej pravidelnej hodinky (práve bežiaci alebo budúci).
function regularAround(now) {
  return REGULAR.map(r => {
    const d = new Date(now)
    d.setHours(r.fromHour, 0, 0, 0)
    d.setDate(d.getDate() + (r.weekday - d.getDay() + 7) % 7)
    const len = (r.toHour - r.fromHour) * 3600000
    if (d.getTime() + len <= now) d.setDate(d.getDate() + 7) // tohtotýždňová už skončila
    const start = d.getTime()
    return { id: 'regular-' + start, start, end: start + len, bonuses: r.bonuses, mult: r.mult, gift: null, msg: r.msg, msgs: [r.msg] }
  })
}

const num = v => Math.max(0, Math.min(100000, parseInt(v, 10) || 0))

function normalize(h) {
  const g = h.gift || {}
  const gift = { coins: num(g.coins), diamonds: num(g.diamonds), event: num(g.event) }
  return {
    id: 'hh-' + h.start,
    start: new Date(h.start).getTime(),
    end: new Date(h.end).getTime(),
    bonuses: (h.bonuses || []).filter(b => BONUSES[b]),
    mult: MULTS.includes(h.mult) ? h.mult : 2,
    gift: gift.coins || gift.diamonds || gift.event ? gift : null,
    msg: String(h.msg || '').slice(0, 1200),
    msgs: String(h.msg || '').split('\n').map(m => m.trim().slice(0, 120)).filter(Boolean).slice(0, 10),
    final: !!h.final,
    code: normCode(h.code).slice(0, 20),
    codeItem: String(h.codeItem || ''),
    release: String(h.release || ''),
    boss: String(h.boss || ''), // ⚔️ boss hodinky; kód sa ukáže, až keď padne
  }
}

const normCode = s => String(s || '').toUpperCase().replace(/[\s-]/g, '')

const codeLocked = h => !!h.boss && !bossDead(h.boss)

// Pre promo.js: kód zo šťastnej hodinky → { item, expired }, alebo null keď taký nie je.
export function findHappyCode(code) {
  const now = Date.now()
  const hits = remote.map(normalize).filter(h => h.code && h.code === normCode(code))
  if (!hits.length) return null
  const live = hits.find(h => now >= h.start && now < h.end)
  if (live) return { item: live.codeItem, expired: false, locked: codeLocked(live) }
  if (hits.some(h => now < h.start)) return { item: hits[0].codeItem, notYet: true }
  return { item: hits[0].codeItem, expired: true }
}

function allHours(now) {
  return remote.map(normalize)
    .filter(h => !isNaN(h.start) && !isNaN(h.end) && h.end > h.start && (h.bonuses.length || h.gift || h.msgs.length || h.code))
    .concat(regularAround(now))
}

export function activeHappyHour() {
  const now = Date.now()
  const act = allHours(now).filter(h => now >= h.start && now < h.end)
  if (!act.length) return null
  return { list: act, end: Math.max(...act.map(h => h.end)) }
}

function nextHappyHour() {
  const now = Date.now()
  return allHours(now).filter(h => h.start > now).sort((a, b) => a.start - b.start)[0] || null
}

// Beží práve 🔥 finále? (drak vtedy dostáva dvojité údery)
export const happyFinal = () => { const a = activeHappyHour(); return !!a && a.list.some(h => h.final) }

// Násobič pre daný bonus (najväčší z bežiacich hodiniek a ⚡ boostov), inak 1.
export function happyMult(bonus) {
  const a = activeHappyHour()
  const boost = liveBoost(bonus)
  if (!a) return boost
  return Math.max(boost, ...a.list.filter(h => h.bonuses.includes(bonus)).map(h => h.mult))
}

// Celé číslo aj pri 1,5×: polovica sa zaokrúhli náhodne hore alebo dole,
// takže 1 minca dá raz 1, raz 2 a v priemere presne 1,5.
export function times(n, mult) {
  const x = n * mult, whole = Math.floor(x)
  return whole + (Math.random() < x - whole ? 1 : 0)
}

// Cena v bežnom obchode počas výpredaja (−50 %).
export function happyPrice(price) {
  if (!price || happyMult('sale') === 1) return price
  return Math.max(1, Math.ceil(price * SALE))
}

// ---------- lístky a darčeky (raz za hodinku na zariadení) ----------

function claimOnce(key, ids) {
  const got = JSON.parse(localStorage.getItem(key) || '[]')
  const fresh = ids.filter(id => !got.includes(id))
  if (fresh.length) localStorage.setItem(key, JSON.stringify(got.concat(fresh).slice(-50)))
  return fresh
}

function grantTickets(a) {
  const ids = a.list.filter(h => h.bonuses.includes('tickets')).map(h => h.id)
  if (!ids.length || !claimOnce('hhTickets', ids).length) return
  state.eventTickets = Math.max(state.eventTickets, 5)
  state.eventTicketRefillAt = 0
  if (state.val) { state.val.tickets = Math.max(state.val.tickets, 3); state.val.refillAt = 0 }
  saveAll()
}

async function grantGifts(a) {
  const withGift = a.list.filter(h => h.gift)
  if (!withGift.length) return
  const fresh = claimOnce('hhGifts', withGift.map(h => h.id))
  if (!fresh.length) return
  const sum = { coins: 0, diamonds: 0, event: 0 }
  withGift.filter(h => fresh.includes(h.id)).forEach(h => { sum.coins += h.gift.coins; sum.diamonds += h.gift.diamonds; sum.event += h.gift.event })
  const got = []
  const coins = await import('./coins.js')
  if (sum.coins) { coins.addCoins(sum.coins); got.push(`🪙 ${sum.coins}`) }
  if (sum.diamonds) { coins.addDiamonds(sum.diamonds, true); got.push(`💎 ${sum.diamonds}`) }
  if (sum.event) {
    const e = await giveEventCurrency(sum.event)
    if (e) got.push(e)
  }
  if (got.length) { giftNote = '🎁 Darček pre teba: ' + got.join(' · '); saveAll(); render() }
}

// Eventová mena podľa toho, čo práve beží (bez násobiča — darček je presne toľko).
async function giveEventCurrency(n) {
  try {
    const val = await import('./valentin.js')
    if (val.isValentinActive()) { state.val.hearts += n; state.val.earned += n; return `💝 ${n}` }
  } catch {}
  try {
    const fas = await import('./fasiangy.js')
    if (fas.isFasiangyActive()) { fas.addMasks(n); return `🎭 ${n}` }
  } catch {}
  try {
    const ev = await import('./event.js')
    if (ev.isEventActive()) { state.giftCoins += n; state.giftCoinsEarnedTotal += n; return `🎁 ${n}` }
  } catch {}
  try {
    const m = await import('./masters-event.js')
    if (m.isMastersEventActive()) { m.addPassStars(n, 'Šťastná hodinka', true); return `⭐ ${n}` }
  } catch {}
  return ''
}

// ---------- banner ----------

function fmtLeft(ms) {
  const t = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0')
}

function hourText(h) {
  const parts = h.bonuses.map(b => `${BONUSES[b].icon} ${BONUSES[b].label(h.mult)}`)
  if (h.gift) parts.push('🎁 darček pre všetkých')
  return parts.join(' · ')
}

// Bonusy ako farebné odznaky; násobič je veľké „×5“.
function chipsHtml(h) {
  const chips = h.bonuses.map(b => {
    const big = b === 'sale' ? '−50%' : b === 'tickets' ? 'zadarmo' : '×' + h.mult
    const text = { coins: 'mince', event: 'eventová mena', cards: 'šanca na kartu', diamonds: 'diamanty', sale: 'v obchode', tickets: 'lístky' }[b]
    return `<span class="hh-chip hh-chip-${b}"><span class="hh-chip-ico">${BONUSES[b].icon}</span><b>${big}</b><span>${text}</span></span>`
  })
  if (h.gift) chips.push('<span class="hh-chip hh-chip-gift"><span class="hh-chip-ico">🎁</span><b>darček</b><span>pre všetkých</span></span>')
  return chips.join('')
}

// Bodky pod správou (koľko ich je a ktorá svieti) — len keď je správ viac.
function dotsHtml(n) {
  return n > 1 ? `<div class="hh-dots">${'<i></i>'.repeat(n)}</div>` : ''
}

// Koľkatá správa má práve svietiť — od chvíle, keď hráč tieto správy prvýkrát uvidel
// (uložené, aby sa po obnovení stránky neopakovali). Číslo ≥ počet = všetky už videl.
function msgIndex(key, now) {
  const seen = JSON.parse(localStorage.getItem('hhMsgSeen') || '{}')
  if (!seen[key]) {
    seen[key] = now
    const keys = Object.keys(seen)
    if (keys.length > 30) delete seen[keys[0]]
    localStorage.setItem('hhMsgSeen', JSON.stringify(seen))
  }
  return Math.floor((now - seen[key]) / MSG_MS)
}

// Ukáže správu i (každých 10 s ďalšia, každá len raz) s plynulým prechodom.
// Po poslednej sa ukáže fallback (alebo nič).
function showMsg(el, msgs, i, fallback = '') {
  const box = el.querySelector('.hh-sub')
  if (!box) return
  i = Math.min(i, msgs.length) // po poslednej správe už len fallback (bez ďalších animácií)
  const text = i < msgs.length ? msgs[i] : fallback
  if (box.dataset.text === text && box.dataset.i === String(i)) return
  box.dataset.text = text
  box.dataset.i = String(i)
  box.textContent = text
  box.classList.remove('hh-msg-in')
  void box.offsetWidth // reštart animácie
  box.classList.add('hh-msg-in')
  el.querySelectorAll('.hh-dots i').forEach((d, j) => d.classList.toggle('on', j === i))
  const dots = el.querySelector('.hh-dots')
  if (dots) dots.hidden = i >= msgs.length // bodky zmiznú, keď sú všetky správy prečítané
  // 🎟️ kód na limitovanú vec = posledná správa — objaví sa po prečítaní všetkých a ostane
  const code = el.querySelector('.hh-code')
  if (code && code.hidden && i >= msgs.length) code.hidden = false
}

// Blok s kódom (skrytý, kým hráč neprečíta všetky správy).
function codeHtml(h) {
  if (!h || !h.code) return ''
  if (codeLocked(h)) return `<div class="hh-code hh-locked" hidden>
    <span class="hh-code-ico">🔒</span>
    <div class="hh-code-text">Kód na limitovanú vec sa ukáže, až keď padne <b>${escapeHtml(bossName(h.boss) || 'boss')}</b>!</div>
  </div>`
  const it = itemById(h.codeItem)
  const prize = it ? `${it.type === 'icon' ? it.value + ' ' : ''}<b>${escapeHtml(it.name)}</b>` : '<b>limitovanú vec</b>'
  return `<div class="hh-code" hidden>
    <span class="hh-code-ico">🎟️</span>
    <div class="hh-code-text">Kód na limitovanú vec ${prize}:<code>${escapeHtml(h.code)}</code>
      <small>Platí len kým beží hodinka · Obchod → Kódy</small></div>
    <button class="hh-code-btn" data-hh="redeem" data-code="${escapeHtml(h.code)}">Uplatniť</button>
  </div>`
}

// Viac hodiniek naraz → každý bonus len raz, s najvyšším násobičom (presne ako platí v happyMult).
function mergedChipsHtml(list) {
  const order = Object.keys(BONUSES)
  const best = {}
  list.forEach(h => h.bonuses.forEach(b => { best[b] = Math.max(best[b] || 0, h.mult) }))
  return order.filter(b => best[b]).map(b => chipsHtml({ bonuses: [b], mult: best[b], gift: null })).join('') +
    (list.some(h => h.gift) ? chipsHtml({ bonuses: [], mult: 1, gift: true }) : '')
}

let shapeKey = ''   // čo je v banneri — keď sa nezmení, len sa posunú hodiny a pásik

function render() {
  const el = $('hhBanner')
  if (!el) return
  const now = Date.now()
  const a = activeHappyHour()
  if (a) {
    grantTickets(a)
    grantGifts(a)
    const happy = a.list.filter(h => h.bonuses.length || h.gift)
    const msgs = a.list.flatMap(h => h.msgs)
    const withCode = a.list.find(h => h.code)
    el.hidden = false
    if (happy.length) {
      const start = Math.min(...happy.map(h => h.start))
      const end = Math.max(...happy.map(h => h.end))
      // nadväzujúce 🔥 finále (začína presne keď táto časť končí)
      const fin = allHours(now).find(h => h.final && h.start === end)
      const isFinal = happy.some(h => h.final)
      const key = 'live|' + a.list.map(h => h.id).join(',') + '|' + giftNote + '|' + (fin ? fin.id : '') + '|' + (withCode ? withCode.code + codeLocked(withCode) : '')
      if (key !== shapeKey) {
        shapeKey = key
        el.className = 'hh-live' + (isFinal ? ' hh-final' : '')
        el.innerHTML = `
          <span class="hh-spark s1">✦</span><span class="hh-spark s2">✧</span><span class="hh-spark s3">✦</span>
          <div class="hh-head">
            <span class="hh-icon">${isFinal ? '🔥' : '🎉'}</span>
            <div class="hh-heading">
              <div class="hh-title">${isFinal ? 'Finále šťastnej hodinky!' : 'Šťastná hodinka!'}</div>
              <div class="hh-sub"></div>
              ${dotsHtml(msgs.length)}
            </div>
            <div class="hh-clock"><small>${fin ? '🔥 finále ' + fin.mult + '× o' : 'končí o'}</small><b class="hh-left"></b></div>
            <button class="hh-mute" data-hh="music" title="Hudba šťastnej hodinky">${isMusicMuted() ? '🔇' : '🎵'}</button>
          </div>
          <div class="hh-chips">${mergedChipsHtml(happy)}</div>
          ${happy.filter(h => h.release).map(h => `<div class="hh-release">🚀 Práve vyšiel nový update: <b>${escapeHtml(releaseName(h.release))}</b>!</div>`).join('')}
          ${codeHtml(withCode)}
          <div class="hh-bar"><span class="hh-bar-fill"></span></div>
          ${giftNote ? `<div class="hh-gift">${giftNote}</div>` : ''}`
      }
      el.querySelector('.hh-left').textContent = fmtLeft(end - now)
      updateMusic(true, isFinal) // 🎵 hudba (vo finále rýchlejšia)
      const fallback = isFinal ? 'Posledné minúty — najväčšie bonusy!' : 'Bonusy pre všetkých hráčov'
      showMsg(el, msgs, msgs.length ? msgIndex('live|' + new Date(now).toDateString() + '|' + msgs.join('|'), now) : 0, fallback)
      el.querySelector('.hh-bar-fill').style.width = Math.max(0, Math.min(100, (end - now) / (end - start) * 100)) + '%'
    } else {
      updateMusic(false)
      const key = 'news|' + msgs.join('|') + '|' + (withCode ? withCode.code : '')
      const i = msgs.length ? msgIndex(key, now) : 0
      // všetky oznamy už videl a nie je kód → banner zmizne; s kódom ostane do konca
      if (i >= msgs.length && !withCode) { shapeKey = ''; el.hidden = true; return }
      const look = key + (withCode ? codeLocked(withCode) : '')
      if (look !== shapeKey) {
        shapeKey = look
        el.className = 'hh-news'
        el.innerHTML = `<div class="hh-news-row"><span class="hh-icon">📢</span><div class="hh-news-list"><div class="hh-sub"></div>${dotsHtml(msgs.length)}</div></div>${codeHtml(withCode)}`
      }
      showMsg(el, msgs, i)
    }
    return
  }
  giftNote = ''
  updateMusic(false)
  const n = nextHappyHour()
  if (n && (n.bonuses.length || n.gift) && n.start - now <= SOON_MS) {
    const key = 'soon|' + n.id
    if (key !== shapeKey) {
      shapeKey = key
      el.hidden = false
      el.className = 'hh-soon'
      el.innerHTML = `
        <span class="hh-icon">⏰</span>
        <div class="hh-heading">
          <div class="hh-title">Šťastná hodinka už čoskoro!</div>
          <div class="hh-chips hh-chips-sm">${chipsHtml(n)}</div>
        </div>
        <div class="hh-clock"><small>začína o</small><b class="hh-left"></b></div>`
    }
    el.querySelector('.hh-left').textContent = fmtLeft(n.start - now)
    return
  }
  shapeKey = ''
  el.hidden = true
}

function escapeHtml(t) {
  return String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

export async function initHappyHour() {
  const el = $('hhBanner')
  if (el) el.addEventListener('click', e => {
    const b = e.target.closest('[data-hh="redeem"]')
    if (b) import('./shop.js').then(m => m.redeemPromo(b.dataset.code))
    const mu = e.target.closest('[data-hh="music"]')
    if (mu) mu.textContent = toggleMusicMute() ? '🔇' : '🎵'
  })
  await load()
  render()
  setInterval(() => { if (!cloud) load() }, POLL_MS)
  watchLive(data => { cloudReady = true; cloud = data ? clean(data) : null; apply(); render() })
  clearInterval(tick)
  tick = setInterval(render, 1000)
}

// pre admin panel
export function getRemoteReleases() { return { ...remoteReleases } }
export const isLiveReady = () => cloudReady
export function getSource(live) { return live ? cloud || { hours: [], releases: {}, messages: [], codes: [], quests: [], bosses: [], boosts: [], seasons: [], timers: [], races: [], news: [] } : file }
export const getLiveCodes = () => both('codes') // pre promo.js
export async function reloadHappyHours() { await load(); render() }
export const describeHour = h => hourText(normalize(h))
