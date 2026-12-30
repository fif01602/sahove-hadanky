// 🃏 ALBUM KARIET — zbieranie kariet.
// Karty padajú: ~každá 5. čisto vyriešená úloha (prvé vyriešenie, bez nápovedy/chyby),
// 1 karta za dokončenú dennú výzvu, 1 karta za odohraný Týždenný turnaj,
// a z balíčkov (🪙 / 💎). Duplikáty sa rovno menia na mince.
// Keď je album plný, karty už nepadajú a balíčky sa nedajú kúpiť (žiadne ďalšie duplikáty).
// Dokončená sada → 💎, celý album → 💎 + titul Zberateľ (achievement).

import { state, saveAll } from './state.js'
import { happyMult } from './happy-hour.js'
import { addCoins, addDiamonds, exchangeBalances } from './coins.js'
import { soundAchievement } from './audio.js'
import { launchConfetti } from './confetti.js'
import { checkAchievements } from './achievements.js'
import { isUpdate1412Released, onUpdate1412Release } from './update-1412.js'
import { CARD_RARITIES, CARD_SETS, ALL_CARDS, cardById, PACKS, ALBUM_COMPLETE_REWARD } from './album-data.js'

const PUZZLE_DROP_CHANCE = 0.2
const $ = id => document.getElementById(id)

let tab = 'album'     // album | packs
let view = null       // null | { type: 'card', id } | { type: 'reveal', results, notes, flipped:Set }
let pendingPack = null
let message = ''

export const isAlbumReleased = isUpdate1412Released

const owned = id => (state.albumCards[id] || 0) > 0
export const ownedCount = () => ALL_CARDS.filter(c => owned(c.id)).length

// ---------- losovanie ----------

function rollRarity() {
  const entries = Object.entries(CARD_RARITIES)
  let x = Math.random() * entries.reduce((a, [, r]) => a + r.weight, 0)
  for (const [id, r] of entries) { if ((x -= r.weight) < 0) return id }
  return 'common'
}

function rollCard(rarity) {
  const pool = ALL_CARDS.filter(c => c.rarity === rarity)
  let card = pool[Math.floor(Math.random() * pool.length)]
  // jeden opravný pokus, ak je to duplikát a v tejto vzácnosti ešte niečo chýba
  if (owned(card.id) && pool.some(c => !owned(c.id))) card = pool[Math.floor(Math.random() * pool.length)]
  return card
}

// Pridá n kariet. guarantee = posledná karta má aspoň túto vzácnosť (epic → 80 % epická, 20 % legendárna).
// Vráti { results: [{ card, isNew, dupCoins }], notes: [texty o dokončených sadách] }.
function grantCards(n, guarantee) {
  const results = []
  let dupTotal = 0
  for (let i = 0; i < n; i++) {
    let rarity = rollRarity()
    if (guarantee && i === n - 1 && (rarity === 'common' || rarity === 'rare')) {
      rarity = Math.random() < 0.2 ? 'legendary' : 'epic'
    }
    const card = rollCard(rarity)
    const isNew = !owned(card.id)
    state.albumCards[card.id] = (state.albumCards[card.id] || 0) + 1
    const dupCoins = isNew ? 0 : CARD_RARITIES[card.rarity].dupCoins
    dupTotal += dupCoins
    results.push({ card, isNew, dupCoins })
  }
  if (dupTotal) addCoins(dupTotal)
  const notes = checkSets()
  saveAll()
  checkAchievements()
  return { results, notes }
}

function checkSets() {
  const notes = []
  for (const set of CARD_SETS) {
    if (state.albumSetsDone.includes(set.id)) continue
    if (set.cards.every(c => owned(c.id))) {
      state.albumSetsDone.push(set.id)
      addDiamonds(set.reward)
      notes.push(`🎉 Sada <b>${set.icon} ${set.name}</b> je kompletná! 💎 +${set.reward}`)
    }
  }
  if (!state.albumComplete && ownedCount() === ALL_CARDS.length) {
    state.albumComplete = true
    addDiamonds(ALBUM_COMPLETE_REWARD)
    notes.push(`👑 <b>Celý album je plný!</b> 💎 +${ALBUM_COMPLETE_REWARD}`)
  }
  if (notes.length) { soundAchievement(); launchConfetti(2500) }
  return notes
}

// ---------- karty z hry (volajú iné moduly) ----------

// Po čistom prvom vyriešení úlohy (puzzle.js) — šanca na kartu.
const albumFull = () => ownedCount() === ALL_CARDS.length

export function rollPuzzleDrop() {
  if (!isAlbumReleased() || albumFull() || Math.random() >= PUZZLE_DROP_CHANCE * happyMult('cards')) return // 🎉 2× počas šťastnej hodinky
  giveCard('🧩 Za vyriešenú úlohu')
}

// Istá karta (denná výzva, turnaj…).
export function giveCard(source) {
  if (!isAlbumReleased() || albumFull()) return
  const { results, notes } = grantCards(1)
  showToast(results[0], source, notes)
  updateAlbumButton()
}

function showToast({ card, isNew, dupCoins }, source, notes) {
  let t = $('cardToast')
  if (!t) {
    t = document.createElement('button')
    t.id = 'cardToast'
    t.addEventListener('click', () => { t.classList.remove('show'); openAlbum() })
    document.body.appendChild(t)
  }
  const r = CARD_RARITIES[card.rarity]
  t.className = 'card-toast rarity-' + card.rarity
  t.innerHTML = `
    <span class="ct-emoji">${card.emoji}</span>
    <span class="ct-text">
      <small>${source} · ${isNew ? 'NOVÁ KARTA!' : `duplikát → 🪙 +${dupCoins}`}</small>
      <b>${card.name}</b> <span class="ct-rar">${r.icon} ${r.name}</span>
      ${notes.length ? `<small class="ct-note">${notes.join(' ')}</small>` : ''}
    </span>`
  requestAnimationFrame(() => t.classList.add('show'))
  clearTimeout(t._h)
  t._h = setTimeout(() => t.classList.remove('show'), notes.length ? 7000 : 4500)
}

// ---------- tlačidlo / otvorenie ----------

export function updateAlbumButton() {
  const b = $('albumBtn')
  if (!b) return
  b.style.display = isAlbumReleased() ? '' : 'none'
  b.textContent = `🃏 Album kariet · ${ownedCount()}/${ALL_CARDS.length}`
}

export function openAlbum(which) {
  if (!isAlbumReleased()) return
  tab = typeof which === 'string' && which ? which : 'album'
  view = null
  pendingPack = null
  message = ''
  // obchod môže byť otvorený (karta 🃏 Balíčky) — zavrieť
  $('shopModal').classList.remove('open')
  $('shopBackdrop').classList.remove('open')
  $('albumModal').classList.add('open')
  $('albumBackdrop').classList.add('open')
  render()
}

export function closeAlbum() {
  $('albumModal').classList.remove('open')
  $('albumBackdrop').classList.remove('open')
  view = null
  updateAlbumButton()
}

// Obsah karty 🃏 Balíčky v obchode
export function albumShopHtml() {
  return `
    <div class="freezer-card">
      <div class="alb-shop-cards">${PACKS.map(p => `<span>${p.icon}</span>`).join('')}</div>
      <p class="freezer-text">Balíčky kariet do <b>🃏 Albumu kariet</b> — máš ${ownedCount()}/${ALL_CARDS.length} kariet.${albumFull() ? ' 👑 Album je plný, balíčky už netreba.' : ''}</p>
      ${PACKS.map(p => `<p class="freezer-text">${p.icon} <b>${p.name}</b> — ${p.desc} · ${p.currency === 'coins' ? '🪙' : '💎'} ${p.price}</p>`).join('')}
      <button class="shop-btn price coins" data-action="openAlbum" data-arg="packs">🃏 Otvoriť balíčky</button>
    </div>`
}

// ---------- vykreslenie ----------

const head = title => `
  <div class="mx-head">
    <h3>${title}</h3>
    <button class="mx-close" data-alb="close">✕</button>
  </div>`

function cardHtml(c, { big = false, hidden = false } = {}) {
  const n = state.albumCards[c.id] || 0
  if (hidden || !n) {
    return `<div class="alb-card missing rarity-${c.rarity}" title="${CARD_RARITIES[c.rarity].name} — ešte ju nemáš">
      <span class="alb-emoji">❓</span><span class="alb-name">${CARD_RARITIES[c.rarity].name}</span></div>`
  }
  return `<button class="alb-card rarity-${c.rarity} ${big ? 'big' : ''}" data-alb="card" data-id="${c.id}">
    <span class="alb-emoji">${c.emoji}</span>
    <span class="alb-name">${c.name}</span>
    ${n > 1 ? `<span class="alb-count">×${n}</span>` : ''}
  </button>`
}

function render() {
  const m = $('albumModal')
  if (view && view.type === 'card') return renderCard(m)
  if (view && view.type === 'reveal') return renderReveal(m)
  const total = ALL_CARDS.length
  const have = ownedCount()
  m.innerHTML = head('🃏 Album kariet') + `
    <div class="alb-progress"><div style="width:${Math.round(have / total * 100)}%"></div><span>${have}/${total} kariet</span></div>
    <div class="alb-tabs">
      <button class="${tab === 'album' ? 'active' : ''}" data-alb="tab" data-tab="album">📖 Album</button>
      <button class="${tab === 'packs' ? 'active' : ''}" data-alb="tab" data-tab="packs">🎁 Balíčky</button>
    </div>
    ${message ? `<p class="mx-result">${message}</p>` : ''}
    ${tab === 'packs' ? packsHtml() : albumHtml()}`
  message = ''
}

function albumHtml() {
  return `
    <p class="mx-intro">Karty padajú za vyriešené úlohy (asi každá 5.), za dennú výzvu, za Týždenný turnaj
      a z balíčkov. Za kompletnú sadu dostaneš 💎, za celý album 💎 ${ALBUM_COMPLETE_REWARD} a titul <b>Zberateľ</b>.</p>
    ${CARD_SETS.map(s => {
      const have = s.cards.filter(c => owned(c.id)).length
      const done = state.albumSetsDone.includes(s.id)
      return `
      <div class="alb-set-head">
        <span>${s.icon} <b>${s.name}</b> · ${have}/${s.cards.length}</span>
        <span class="${done ? 'alb-done' : ''}">${done ? '✅' : '💎 ' + s.reward}</span>
      </div>
      <div class="alb-grid">${s.cards.map(c => cardHtml(c)).join('')}</div>`
    }).join('')}
    <div class="alb-legend">${Object.values(CARD_RARITIES).map(r => `<span>${r.icon} ${r.name}</span>`).join('')}</div>`
}

function packsHtml() {
  const bal = { coins: state.coins, diamonds: state.diamonds }
  if (albumFull()) return `<p class="mx-intro">👑 <b>Máš plný album!</b> Všetkých ${ALL_CARDS.length} kariet je tvojich, takže karty už nepadajú a balíčky netreba kupovať.</p>
    <p class="alb-balance">Otvorených balíčkov: ${state.albumPacksOpened}</p>`
  return `
    <p class="mx-intro">V balíčku sú 3 náhodné karty. Duplikát sa rovno zmení na mince
      (${Object.values(CARD_RARITIES).map(r => `${r.icon} ${r.dupCoins}`).join(' · ')} 🪙).</p>
    <div class="alb-packs">${PACKS.map(p => {
      const cur = p.currency === 'coins' ? '🪙' : '💎'
      const can = bal[p.currency] >= p.price
      const confirm = pendingPack === p.id
      return `
      <div class="alb-pack ${p.id}">
        <div class="alb-pack-icon">${p.icon}</div>
        <div class="alb-pack-info"><b>${p.name}</b><small>${p.desc}</small></div>
        <button class="alb-buy ${confirm ? 'confirm' : ''}" data-alb="buy" data-id="${p.id}" ${can ? '' : 'disabled'}>
          ${confirm ? `Kúpiť za ${cur} ${p.price}?` : `${cur} ${p.price}`}</button>
      </div>`
    }).join('')}</div>
    <p class="alb-balance">Máš 🪙 ${state.coins} · 💎 ${state.diamonds} · otvorených balíčkov: ${state.albumPacksOpened}</p>`
}

function renderCard(m) {
  const c = cardById(view.id)
  const set = CARD_SETS.find(s => s.id === c.set)
  const r = CARD_RARITIES[c.rarity]
  m.innerHTML = head(`${set.icon} ${set.name}`) + `
    <div class="alb-detail">
      ${cardHtml(c, { big: true })}
      <p class="alb-rar rarity-${c.rarity}">${r.icon} ${r.name} · máš ×${state.albumCards[c.id]}</p>
      <p class="alb-fact">💡 ${c.fact}</p>
    </div>
    <div class="btn-row mx-buttons"><button data-alb="back">← Späť do albumu</button></div>`
}

function renderReveal(m) {
  const { results, notes, flipped, pack } = view
  const all = flipped.size === results.length
  m.innerHTML = head(`${pack.icon} ${pack.name}`) + `
    <p class="mx-intro">${all ? 'Všetky karty sú odkryté!' : 'Klikni na kartu a otoč ju.'}</p>
    <div class="alb-reveal">${results.map((x, i) => `
      <div class="alb-flip ${flipped.has(i) ? 'flipped' : ''}" data-alb="flip" data-i="${i}">
        <div class="alb-flip-inner">
          <div class="alb-face alb-back">🃏</div>
          <div class="alb-face alb-front">
            ${cardHtml(x.card)}
            <span class="alb-tag ${x.isNew ? 'new' : ''}">${x.isNew ? '✨ NOVÁ' : '🪙 +' + x.dupCoins}</span>
          </div>
        </div>
      </div>`).join('')}</div>
    ${all && notes.length ? `<p class="mx-result">${notes.join('<br>')}</p>` : ''}
    <div class="btn-row mx-buttons">
      ${all ? '<button class="mx-primary" data-alb="back">📖 Do albumu</button><button data-alb="tab" data-tab="packs">🎁 Ďalší balíček</button>'
        : '<button data-alb="flipAll">Otočiť všetky</button>'}
    </div>`
}

// ---------- akcie ----------

function buyPack(id) {
  const p = PACKS.find(x => x.id === id)
  if (!p || albumFull()) return
  const bal = p.currency === 'coins' ? state.coins : state.diamonds
  if (bal < p.price) return
  if (pendingPack !== id) { pendingPack = id; return } // prvý klik = potvrdenie
  pendingPack = null
  // platba mení len zostatok (nie „celkovo zarobené“)
  if (p.currency === 'coins') exchangeBalances(-p.price, 0)
  else exchangeBalances(0, -p.price)
  state.albumPacksOpened++
  const { results, notes } = grantCards(p.size, p.guarantee)
  view = { type: 'reveal', results, notes, flipped: new Set(), pack: p }
  updateAlbumButton()
}

function flip(i) {
  if (!view || view.type !== 'reveal' || view.flipped.has(i)) return
  view.flipped.add(i)
  const x = view.results[i]
  if (x.isNew && (x.card.rarity === 'epic' || x.card.rarity === 'legendary')) launchConfetti(1500)
  if (view.flipped.size === view.results.length && view.notes.length) soundAchievement()
}

export function initAlbum() {
  updateAlbumButton()
  onUpdate1412Release(updateAlbumButton)
  $('albumModal').addEventListener('click', e => {
    const b = e.target.closest('[data-alb]')
    if (!b || b.disabled) return
    const a = b.dataset.alb
    if (a === 'close') return closeAlbum()
    if (a === 'tab') { tab = b.dataset.tab; view = null; pendingPack = null }
    else if (a === 'card') view = { type: 'card', id: b.dataset.id }
    else if (a === 'back') { view = null; tab = 'album' }
    else if (a === 'buy') buyPack(b.dataset.id)
    else if (a === 'flip') {
      if (view && view.type === 'reveal' && !view.flipped.has(+b.dataset.i)) {
        flip(+b.dataset.i)
        b.classList.add('flipped') // animácia bez prekreslenia
        if (view.flipped.size < view.results.length) return
        setTimeout(render, 650)
        return
      }
      if (view && view.type === 'reveal') return // klik na už otočenú kartu nič nerobí
    }
    else if (a === 'flipAll') { view.results.forEach((_, i) => flip(i)); document.querySelectorAll('.alb-flip').forEach(el => el.classList.add('flipped')); setTimeout(render, 650); return }
    render()
  })
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && $('albumModal').classList.contains('open')) closeAlbum()
  })
}
