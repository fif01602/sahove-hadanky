// 🐾 ŠACHOVÝ MAZNÁČIK — zvieratko, ktoré rastie, keď riešiš úlohy.
//  • Na začiatku si vyberieš druh a meno. 🥚 → bábätko → malý → veľký → ⭐ legendárny (podľa XP).
//  • Sýtosť a radosť časom klesajú; pridávajú ich úlohy, jedlo za 🪙 a minihra „Chyť figúrku“.
//  • Keď dlho nehráš, je smutný — nikdy však neumrie a XP nestráca.
//  • V noci (21:00–6:00) spí: kŕmiť sa dá, hrať nie.
//  • Sedí v rohu stránky a reaguje na vyriešené úlohy a chyby.
// Vychádza cez šťastnú hodinku (releases.js, id 'maznacik').

import { state, saveAll } from './state.js'
import { getTodayString } from './utils.js'
import { onRelease, isReleased } from './releases.js'
import { addCoins, spend } from './coins.js'
import { launchConfetti } from './confetti.js'
import { soundCorrect, soundWrong, soundAchievement } from './audio.js'
import { showAchievementPopup } from './popup.js'
import { checkAchievements } from './achievements.js'
import { shareText } from './share.js'
import { inviteLink, isInviteReleased } from './invite.js'

const ID = 'maznacik'
const HOUR = 3600000
const FOOD_PER_HOUR = 2     // plná sýtosť vydrží asi 2 dni
const JOY_PER_HOUR = 1.5
const SOLVE_FILL = 1        // koľko sýtosti a radosti pridá jedna úloha
const GAME_JOY_MAX = 20     // najviac radosti za jednu minihru
const LOW = 25              // pod touto hodnotou je smutný
const GAME_MS = 20000
const PAID_GAMES = 3        // za koľko hier denne sú mince
const MAX_GAME_COINS = 5

export const PETS = {
  fox:    { emoji: '🦊', name: 'Líštička', def: 'Ryška' },
  owl:    { emoji: '🦉', name: 'Sovička',  def: 'Húkalka' },
  cat:    { emoji: '🐱', name: 'Mačička',  def: 'Micka' },
  dragon: { emoji: '🐲', name: 'Dráčik',   def: 'Iskierka' },
}

export const STAGES = [
  { xp: 0,   name: 'Vajíčko',    size: 0.75 },
  { xp: 5,   name: 'Bábätko',    size: 0.6 },
  { xp: 40,  name: 'Malý',       size: 0.75 },
  { xp: 150, name: 'Veľký',      size: 0.9 },
  { xp: 500, name: 'Legendárny', size: 1 },
]

const FOODS = [
  { id: 'apple',  icon: '🍎', name: 'Jabĺčko',  price: 5,  food: 20,  joy: 0 },
  { id: 'cookie', icon: '🍪', name: 'Sušienka', price: 10, food: 20,  joy: 15 },
  { id: 'meat',   icon: '🍖', name: 'Večera',   price: 15, food: 50,  joy: 5 },
  { id: 'cake',   icon: '🎂', name: 'Torta',    price: 40, food: 100, joy: 50 },
]

// slot: z každého môže mať na sebe jednu vec
const WEAR = [
  { id: 'cap',     slot: 'hat',  icon: '🧢', name: 'Šiltovka', price: 60,  currency: 'coins' },
  { id: 'tophat',  slot: 'hat',  icon: '🎩', name: 'Cylinder', price: 150, currency: 'coins' },
  { id: 'crown',   slot: 'hat',  icon: '👑', name: 'Koruna',   price: 20,  currency: 'diamonds' },
  { id: 'glasses', slot: 'eyes', icon: '👓', name: 'Okuliare', price: 60,  currency: 'coins' },
  { id: 'shades',  slot: 'eyes', icon: '🕶️', name: 'Slnečné',  price: 100, currency: 'coins' },
  { id: 'scarf',   slot: 'neck', icon: '🧣', name: 'Šál',      price: 80,  currency: 'coins' },
  { id: 'bow',     slot: 'neck', icon: '🎀', name: 'Mašľa',    price: 80,  currency: 'coins' },
  { id: 'medal',   slot: 'neck', icon: '🏅', name: 'Medaila',  price: 10,  currency: 'diamonds' },
]
const MONEY = { coins: '🪙', diamonds: '💎' }

const SAY = {
  good: ['Super! 🎉', 'To bola paráda!', 'Jupí! 💪', 'Ešte jednu!', 'Krásny ťah! ♟️'],
  bad: ['Nevadí, skús to znova! 💛', 'Aj majstri robia chyby.', 'Verím ti!', 'Pokojne si to premysli. 🤔'],
  hungry: ['Som hladný… 🍖', 'Škvŕka mi v brušku…'],
  bored: ['Zahráme sa? 🎾', 'Chýbaš mi…'],
  pat: ['❤️', 'Hihi! 😊', 'To je príjemné!', 'Ešte! 🥰'],
  egg: ['Ťuk, ťuk… 🥚', 'Vajíčko sa pohlo!'],
}

const $ = id => document.getElementById(id)
const any = a => a[Math.floor(Math.random() * a.length)]
const clamp = n => Math.max(0, Math.min(100, n))
const p = () => state.pet

let tab = 'care'
let chosen = 'fox'
let message = ''
let pendingWear = null
let game = null       // { score, end, cell, figure }
let gameTimer = null
let popTimer = null
let sayTimer = null
let lastPat = 0

export const isPetReleased = () => isReleased(ID)
const hasPet = () => !!PETS[p().type]
const isAsleep = () => { const h = new Date().getHours(); return h >= 21 || h < 6 }

// ---------- stav ----------

// Sýtosť a radosť klesajú podľa skutočného času, aj keď je appka zavretá.
function refresh() {
  if (!hasPet()) return
  const now = Date.now()
  const h = Math.max(0, (now - p().last) / HOUR)
  p().food = clamp(p().food - h * FOOD_PER_HOUR)
  p().joy = clamp(p().joy - h * JOY_PER_HOUR)
  p().last = now
}

function petStage() {
  let s = 0
  STAGES.forEach((x, i) => { if (p().xp >= x.xp) s = i })
  return s
}

function mood() {
  if (petStage() === 0) return 'egg'
  if (isAsleep()) return 'sleep'
  if (p().food < LOW) return 'hungry'
  if (p().joy < LOW) return 'bored'
  return p().food > 60 && p().joy > 60 ? 'happy' : 'ok'
}

const MOOD_TEXT = {
  egg: '🥚 Rieš úlohy, nech sa vyliahne!',
  sleep: '💤 Spinká… (vstáva o 6:00)',
  hungry: '🥺 Je hladný',
  bored: '😢 Je mu smutno, chce sa hrať',
  ok: '🙂 Má sa dobre',
  happy: '😄 Je šťastný!',
}

// ---------- reakcie na hru (volá puzzle.js) ----------

export function petSolve() {
  if (!isPetReleased() || !hasPet()) return
  refresh()
  const before = petStage()
  p().xp++
  p().food = clamp(p().food + SOLVE_FILL)
  p().joy = clamp(p().joy + SOLVE_FILL)
  saveAll()
  const after = petStage()
  if (after > before) evolve(after)
  else say(any(after === 0 ? SAY.egg : SAY.good), true)
  render()
}

export function petMistake() {
  if (!isPetReleased() || !hasPet() || petStage() === 0) return
  say(any(SAY.bad))
}

function evolve(stage) {
  launchConfetti(2500)
  soundAchievement()
  showAchievementPopup({
    title: stage === 1 ? '🐣 Vyliahol sa maznáčik!' : '🐾 Maznáčik vyrástol!',
    label: `${PETS[p().type].emoji} ${escapeHtml(p().name)}`,
    desc: 'Nové štádium: ' + STAGES[stage].name,
  })
  say(stage === 1 ? 'Ahoj! Som tu! 🐣' : 'Pozri, aký som veľký! 💪', true)
  checkAchievements()
}

// ---------- zvieratko ----------

function petHtml() {
  const s = petStage()
  const body = s === 0 ? '🥚' : PETS[p().type].emoji
  const worn = s === 0 ? '' : Object.entries(p().wear).map(([slot, id]) => {
    const w = WEAR.find(x => x.id === id)
    return w ? `<span class="pet-wear pet-${slot}">${w.icon}</span>` : ''
  }).join('')
  const m = mood()
  const fx = m === 'sleep' ? '💤' : m === 'hungry' || m === 'bored' ? '💧' : s === 4 ? '✨' : ''
  return `<span class="pet pet-${p().type} pet-s${s} pet-m-${m}" style="--k:${STAGES[s].size}"><span class="pet-body">${body}</span>${worn}${fx ? `<span class="pet-fx">${fx}</span>` : ''}</span>`
}

function renderCorner() {
  const btn = $('petBtn')
  if (btn) btn.style.display = isPetReleased() ? '' : 'none'
  const c = $('petCorner')
  if (!c) return
  c.hidden = !isPetReleased() || (hasPet() && p().hidden)
  if (c.hidden) return
  refresh()
  $('petCornerBody').innerHTML = hasPet() ? petHtml() : '<span class="pet pet-s0" style="--k:.75"><span class="pet-body">🥚</span></span>'
  if (!hasPet()) { $('petSay').textContent = 'Vyber si maznáčika!'; $('petSay').hidden = false }
}

function say(text, jump) {
  renderCorner()
  const b = $('petSay')
  b.textContent = text
  b.hidden = false
  clearTimeout(sayTimer)
  sayTimer = setTimeout(() => { b.hidden = true }, 3500)
  if (jump) {
    const body = $('petCornerBody')
    body.classList.remove('pet-jump')
    void body.offsetWidth // reštart animácie
    body.classList.add('pet-jump')
  }
}

// ---------- okno ----------

function escapeHtml(t) {
  return String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

function bar(label, v, cls) {
  return `<div class="pt-bar"><span>${label}</span><div><i class="${cls}" style="width:${Math.round(v)}%"></i></div><b>${Math.round(v)} %</b></div>`
}

function chooseHtml() {
  return `
    <p class="pt-note">Vyber si zvieratko. Najprv bude vo vajíčku — vyliahne sa, keď vyriešiš <b>${STAGES[1].xp} úloh</b>.</p>
    <div class="pt-choose">${Object.entries(PETS).map(([id, x]) =>
      `<button class="${chosen === id ? 'active' : ''}" data-pet="choose" data-id="${id}"><span>${x.emoji}</span>${x.name}</button>`).join('')}</div>
    <label class="pt-name">Meno <input type="text" id="petNameInput" maxlength="14" placeholder="${PETS[chosen].def}"></label>
    <button class="pt-main" data-pet="adopt">🐾 Toto je môj maznáčik!</button>`
}

function careHtml() {
  const s = petStage()
  const next = STAGES[s + 1]
  const from = STAGES[s].xp
  return `
    ${bar('⭐ Rast', next ? (p().xp - from) / (next.xp - from) * 100 : 100, 'xp')}
    <p class="pt-note">${next ? `Do štádia <b>${next.name}</b> zostáva úloh: <b>${next.xp - p().xp}</b>` : 'Najvyššie štádium! 👑'}</p>
    ${s === 0 ? '' : `
      ${bar('🍖 Sýtosť', p().food, 'food')}
      ${bar('😊 Radosť', p().joy, 'joy')}
      <div class="pt-foods">${FOODS.map(f => `
        <button data-pet="feed" data-id="${f.id}" ${state.coins < f.price ? 'disabled' : ''}>
          <span>${f.icon}</span>${f.name}<small>${f.price} 🪙</small></button>`).join('')}</div>
      <button class="pt-main" data-pet="play" ${isAsleep() ? 'disabled' : ''}>${isAsleep() ? '💤 Spí — hrať sa dá ráno' : '🎾 Zahrať sa: Chyť figúrku'}</button>`}
    <p class="pt-note">Každá nová vyriešená úloha = +1 rast, +${SOLVE_FILL} sýtosť a +${SOLVE_FILL} radosť.</p>`
}

function wearHtml() {
  if (petStage() === 0) return '<p class="pt-note">Vajíčko sa ešte obliecť nedá. 🥚 Najprv sa musí vyliahnuť.</p>'
  return `<div class="pt-wears">${WEAR.map(w => {
    const own = p().owned.includes(w.id)
    const on = p().wear[w.slot] === w.id
    const price = `${w.price} ${MONEY[w.currency]}`
    const label = on ? '✓ Dať dole' : own ? 'Obliecť' : pendingWear === w.id ? `Kúpiť? ${price}` : price
    return `<button class="${on || pendingWear === w.id ? 'active' : ''}" data-pet="wear" data-id="${w.id}" ${!own && state[w.currency] < w.price ? 'disabled' : ''}>
      <span>${w.icon}</span>${w.name}<small>${label}</small></button>`
  }).join('')}</div>`
}

function settingsHtml() {
  return `
    <label class="pt-name">Meno <input type="text" id="petNameInput" maxlength="14" value="${escapeHtml(p().name)}"></label>
    <button class="pt-main" data-pet="rename">💾 Uložiť meno</button>
    <button class="pt-main alt" data-pet="corner">${p().hidden ? '👁️ Ukazovať v rohu stránky' : '🙈 Neukazovať v rohu stránky'}</button>`
}

function gameHtml() {
  return `
    <div class="pt-game-top"><span>Body: <b id="petScore">${game.score}</b></span><span>⏱️ <b id="petTime"></b> s</span></div>
    <div class="pt-grid">${Array.from({ length: 9 }, (_, i) => `<button data-pet="hit" data-i="${i}"></button>`).join('')}</div>
    <p class="pt-note">♟ +1 · ♞ +2 · ♛ +3 · 💣 −2</p>`
}

function render() {
  const el = $('petModal')
  if (!el.classList.contains('open')) return
  refresh()
  let body
  if (!hasPet()) body = chooseHtml()
  else if (game) body = gameHtml()
  else {
    const tabs = [['care', '🍖 Starostlivosť'], ['wear', '🎩 Oblečenie'], ['set', '⚙️ Nastavenia']]
    body = `
      <div class="pt-stage"><button class="pt-pet" data-pet="pat" title="Pohladkať">${petHtml()}</button></div>
      <div class="pt-title"><b>${escapeHtml(p().name)}</b> · ${STAGES[petStage()].name}${isInviteReleased() ? ' <button class="pt-share" data-pet="share" title="Ukázať kamarátom">📤</button>' : ''}</div>
      <div class="pt-mood">${MOOD_TEXT[mood()]}</div>
      <div class="pt-tabs">${tabs.map(([id, l]) => `<button class="${tab === id ? 'active' : ''}" data-pet="tab" data-id="${id}">${l}</button>`).join('')}</div>
      ${message ? `<div class="pt-msg">${message}</div>` : ''}
      ${tab === 'care' ? careHtml() : tab === 'wear' ? wearHtml() : settingsHtml()}`
  }
  el.innerHTML = `<div class="pt-head"><h2>🐾 Šachový maznáčik</h2><button class="pt-close" data-pet="close" title="Zavrieť">✕</button></div>${body}`
}

export function openPet() {
  if (!isPetReleased()) return
  ;['gamesMenuPanel', 'gamesMenuBackdrop'].forEach(id => { const n = $(id); if (n) n.classList.remove('open') })
  tab = 'care'
  message = ''
  pendingWear = null
  $('petModal').classList.add('open')
  $('petBackdrop').classList.add('open')
  render()
}

export function closePet() {
  stopGame()
  $('petModal').classList.remove('open')
  $('petBackdrop').classList.remove('open')
  renderCorner()
}

// ---------- akcie ----------

function adopt() {
  const name = $('petNameInput').value.trim() || PETS[chosen].def
  Object.assign(p(), { type: chosen, name, xp: 0, food: 80, joy: 80, last: Date.now() })
  saveAll()
  $('petSay').hidden = true
  soundAchievement()
}

function feed(id) {
  const f = FOODS.find(x => x.id === id)
  if (!f || state.coins < f.price || petStage() === 0) return
  refresh()
  if (p().food > 99 && (!f.joy || p().joy > 99)) { message = 'Už je plné bruško, ďakujem! 😋'; return }
  spend('coins', f.price)
  p().food = clamp(p().food + f.food)
  p().joy = clamp(p().joy + f.joy)
  saveAll()
  soundCorrect()
  message = `${f.icon} Mňam! To bolo dobré.`
}

function wear(id) {
  const w = WEAR.find(x => x.id === id)
  if (!w || petStage() === 0) return
  if (!p().owned.includes(id)) {
    if (state[w.currency] < w.price) return
    if (pendingWear !== id) { pendingWear = id; return } // druhý klik = potvrdenie
    spend(w.currency, w.price)
    p().owned.push(id)
    p().wear[w.slot] = id
    message = `${w.icon} Pristane mu to!`
    soundAchievement()
  } else if (p().wear[w.slot] === id) delete p().wear[w.slot]
  else p().wear[w.slot] = id
  pendingWear = null
  saveAll()
  checkAchievements()
}

function pat() {
  if (petStage() === 0) message = any(SAY.egg)
  else if (isAsleep()) message = '🤫 Pššt, spinká…'
  else {
    message = any(SAY.pat)
    // radosť z hladkania len raz za 30 s, aby sa nedala naklikať
    if (Date.now() - lastPat > 30000) { lastPat = Date.now(); p().joy = clamp(p().joy + 2); saveAll() }
  }
}

// ---------- minihra Chyť figúrku ----------

const FIGURES = [['♟︎', 1, 5], ['♞︎', 2, 3], ['♛︎', 3, 1], ['💣', -2, 2]] // znak, body, váha

function startGame() {
  if (game || isAsleep() || petStage() === 0) return
  game = { score: 0, end: Date.now() + GAME_MS, cell: 0, figure: null }
  render()
  pop()
  updateTime()
  gameTimer = setInterval(updateTime, 200)
}

function updateTime() {
  if (!game) return
  const left = game.end - Date.now()
  if (left <= 0) { endGame(); return }
  const t = $('petTime')
  if (t) t.textContent = Math.ceil(left / 1000)
}

// Figúrka vyskočí vždy na inom políčku; ku koncu sa hra zrýchľuje.
function pop() {
  if (!game) return
  let r = Math.random() * FIGURES.reduce((s, f) => s + f[2], 0)
  game.figure = FIGURES.find(f => (r -= f[2]) < 0) || FIGURES[0]
  game.cell = (game.cell + 1 + Math.floor(Math.random() * 8)) % 9
  document.querySelectorAll('.pt-grid button').forEach((b, i) => {
    b.textContent = i === game.cell ? game.figure[0] : ''
    b.className = i === game.cell ? 'up' : ''
  })
  clearTimeout(popTimer)
  popTimer = setTimeout(pop, 550 + 400 * Math.max(0, game.end - Date.now()) / GAME_MS)
}

function hit(i) {
  if (!game || i !== game.cell) return
  game.score = Math.max(0, game.score + game.figure[1])
  if (game.figure[1] > 0) soundCorrect(); else soundWrong()
  $('petScore').textContent = game.score
  pop()
}

function stopGame() {
  clearInterval(gameTimer)
  clearTimeout(popTimer)
  game = null
}

function endGame() {
  const score = game.score
  stopGame()
  const today = getTodayString()
  if (p().gameDay !== today) Object.assign(p(), { gameDay: today, games: 0 })
  p().games++
  const joy = Math.min(GAME_JOY_MAX, score)
  const coins = p().games <= PAID_GAMES ? Math.min(MAX_GAME_COINS, Math.floor(score / 4)) : 0
  p().joy = clamp(p().joy + joy)
  p().best = Math.max(p().best, score)
  saveAll()
  if (coins) addCoins(coins)
  message = `🎾 Body: <b>${score}</b> (rekord ${p().best}) · +${joy} radosť${coins ? ` · +${coins} 🪙` : ''}`
  tab = 'care'
  render()
}

// ---------- štart ----------

export function initPet() {
  const modal = $('petModal')
  // pointerdown: v minihre figúrky rýchlo miznú, klik by sa často nestihol
  modal.addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-pet="hit"]')
    if (b) hit(parseInt(b.dataset.i, 10))
  })
  modal.addEventListener('click', e => {
    const b = e.target.closest('[data-pet]')
    if (!b) return
    const a = b.dataset.pet, id = b.dataset.id
    if (a === 'hit') return
    if (a === 'close') { closePet(); return }
    message = ''
    if (a !== 'wear') pendingWear = null
    if (a === 'choose') {
      const typed = $('petNameInput').value // rozpísané meno sa nesmie stratiť
      chosen = id
      render()
      $('petNameInput').value = typed
      return
    }
    if (a === 'play') { startGame(); return }
    if (a === 'share') {
      const P = PETS[p().type]
      shareText(`🐾 Môj maznáčik ${p().name} ${P.emoji} ${petStage() ? 'je už ' + STAGES[petStage()].name.toLowerCase() : 'je zatiaľ vajíčko 🥚'}! (⭐ ${Math.floor(p().xp)} XP)\nRastie, keď riešim šachové úlohy ♟ Vychovaj si aj ty svojho:\n${inviteLink()}`, b)
      return
    }
    if (a === 'tab') tab = id
    else if (a === 'adopt') adopt()
    else if (a === 'feed') feed(id)
    else if (a === 'wear') wear(id)
    else if (a === 'pat') pat()
    else if (a === 'rename') {
      const n = $('petNameInput').value.trim()
      if (n) { p().name = n; saveAll(); message = '💾 Meno uložené.' }
    }
    else if (a === 'corner') { p().hidden = !p().hidden; saveAll() }
    render()
    renderCorner()
  })
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modal.classList.contains('open')) closePet()
  })
  renderCorner()
  onRelease(ID, renderCorner)
  setInterval(renderCorner, 60 * 1000)
  // po otvorení appky povie, čo potrebuje
  setTimeout(() => {
    if (!isPetReleased() || !hasPet()) return
    const m = mood()
    if (m === 'hungry' || m === 'bored') say(any(SAY[m]))
  }, 3000)
}
