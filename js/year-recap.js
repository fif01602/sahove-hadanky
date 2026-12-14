// 📊 TVOJ ŠACHOVÝ ROK 2026 — prehľad v štýle „príbehov“: celá obrazovka, slajdy
// s animovanými číslami, šachový typ a záverečná karta, ktorá sa dá uložiť ako obrázok.
// Vychádza cez šťastnú hodinku (releases.js, id 'rok2026'); dostupný do 31. 1. 2027.
// Za pozretie celého prehľadu je raz odmena.

import { state, saveAll } from './state.js'
import { onRelease, isReleased } from './releases.js'
import { PUZZLE_THEMES } from './puzzle-filters.js'
import { ACHIEVEMENTS } from './achievements.js'
import { ALL_CARDS } from './album-data.js'
import { addCoins, addDiamonds } from './coins.js'
import { launchConfetti } from './confetti.js'

const ID = 'rok2026'
const UNTIL = '2027-02-01T00:00:00'
const REWARD = { coins: 50, diamonds: 5 }
const SLIDE_MS = 7000

const $ = id => document.getElementById(id)
let slides = []
let idx = 0
let timer = null

export const isRecapAvailable = () => isReleased(ID) && Date.now() < new Date(UNTIL).getTime()

// ---------- štatistiky ----------

const fmtNum = n => Math.round(n).toLocaleString('sk-SK')

function themeName(t) {
  return PUZZLE_THEMES[t] || t
}

function computeStats() {
  const solved = state.solvedPuzzleIds.length
  const secs = state.totalTime || 0
  const hist = (state.ratingHistory || []).filter(n => typeof n === 'number')
  const ratingStart = hist.length ? hist[0] : 1000
  const ratingPeak = Math.max(state.playerRating, ...hist)
  const themes = Object.entries(state.themeStats || {}).filter(([t]) => t !== 'all')
  const fav = themes.slice().sort((a, b) => b[1].attempts - a[1].attempts)[0]
  const best = themes.filter(([, s]) => s.attempts >= 5).sort((a, b) => b[1].solved / b[1].attempts - a[1].solved / a[1].attempts)[0]
  const attempts = themes.reduce((s, [, v]) => s + v.attempts, 0)
  const correct = themes.reduce((s, [, v]) => s + v.solved, 0)
  return {
    solved,
    secs,
    avg: solved ? secs / solved : 0,
    bestStreak: state.bestStreak || 0,
    bestDayStreak: state.bestDayStreak || 0,
    recordDay: state.recordDaySolved || 0,
    ratingStart,
    rating: state.playerRating,
    ratingPeak,
    fav: fav ? themeName(fav[0]) : null,
    best: best ? { name: themeName(best[0]), pct: Math.round(best[1].solved / best[1].attempts * 100) } : null,
    accuracy: attempts ? correct / attempts : 0,
    coins: state.coinsEarnedTotal || 0,
    diamonds: state.diamondsEarnedTotal || 0,
    ach: state.unlockedAchievements.length,
    achAll: ACHIEVEMENTS.length,
    cards: Object.keys(state.albumCards || {}).length,
    cardsAll: ALL_CARDS.length,
  }
}

// Šachový typ podľa toho, ako hráš
function chessType(s) {
  if (s.solved >= 500) return { icon: '🔥', name: 'Neúnavný bojovník', text: 'Úlohy ťa nikdy neomrzia — riešiš a riešiš!' }
  if (s.rating >= 1600) return { icon: '🧠', name: 'Šachový mysliteľ', text: 'Vidíš ďalej ako ostatní. Ťažké úlohy sú tvoj svet.' }
  if (s.solved >= 20 && s.avg > 0 && s.avg < 25) return { icon: '⚡', name: 'Bleskový taktik', text: 'Nájdeš riešenie skôr, ako sa súper stihne nadýchnuť.' }
  if (s.accuracy >= 0.8 && s.solved >= 20) return { icon: '🎯', name: 'Presný strelec', text: 'Skoro každý tvoj ťah sedí ako uliaty.' }
  if (s.bestDayStreak >= 7) return { icon: '📅', name: 'Verný šachista', text: 'Deň čo deň pri šachovnici — to je disciplína!' }
  return { icon: '🌱', name: 'Rastúci talent', text: 'Toto je len začiatok. Rok 2027 bude tvoj!' }
}

function timeText(secs) {
  const h = Math.floor(secs / 3600)
  const m = Math.round((secs % 3600) / 60)
  return h ? `${h} h ${m} min` : `${m} min`
}

// ---------- slajdy ----------

function buildSlides() {
  const s = computeStats()
  const type = chessType(s)
  const name = escapeHtml(state.profileName || 'Hráč')
  const list = [
    { bg: 'g1', html: `<div class="yr-emoji">♟️</div><div class="yr-kicker">Ahoj, ${name}!</div>
      <h2>Tvoj šachový rok<br><span class="yr-year">2026</span></h2><p>Pozrime sa, čo si tento rok dokázal…</p>
      <p class="yr-hint">Ťukni vpravo = ďalej · vľavo = späť</p>` },
    { bg: 'g2', html: `<div class="yr-emoji">🧩</div><div class="yr-kicker">Vyriešil si</div>
      <div class="yr-big" data-count="${s.solved}">0</div><div class="yr-unit">úloh</div>
      <p>${s.solved >= 64 ? `To je ${Math.floor(s.solved / 64)}× viac, ako má šachovnica políčok! 🤯` : s.solved ? 'Každá úloha ťa posunula ďalej!' : 'Rok 2027 je ideálny na prvé úlohy!'}</p>` },
    { bg: 'g3', html: `<div class="yr-emoji">⏱️</div><div class="yr-kicker">Pri šachu si strávil</div>
      <div class="yr-big yr-big-text">${timeText(s.secs)}</div>
      <p>${s.secs >= 5400 ? `To je ako ${Math.floor(s.secs / 5400)}× pozrieť celý film 🎬` : 'Aj krátky tréning sa počíta!'}${s.recordDay ? `<br>Rekord: <b>${s.recordDay}</b> úloh za jeden deň.` : ''}</p>` },
    { bg: 'g4', html: `<div class="yr-emoji">🔥</div><div class="yr-kicker">Najdlhšia séria</div>
      <div class="yr-big" data-count="${s.bestStreak}">0</div><div class="yr-unit">úloh za sebou bez chyby</div>
      <p>${s.bestDayStreak ? `A <b>${s.bestDayStreak}</b> ${s.bestDayStreak === 1 ? 'deň' : s.bestDayStreak < 5 ? 'dni' : 'dní'} hrania za sebou 📅` : ''}</p>` },
    { bg: 'g5', html: `<div class="yr-emoji">📈</div><div class="yr-kicker">Tvoj rating</div>
      <div class="yr-rating"><span>${s.ratingStart}</span><b>→</b><span class="yr-big" data-count="${s.rating}">0</span></div>
      <p>${s.rating > s.ratingStart ? `Zlepšil si sa o <b>+${s.rating - s.ratingStart}</b>! 💪` : 'Rating je len číslo — dôležité je, že hráš!'}<br>Najvyšší vrchol: <b>${s.ratingPeak}</b> ⛰️</p>` },
    { bg: 'g6', html: `<div class="yr-emoji">⭐</div><div class="yr-kicker">Tvoje témy</div>
      ${s.fav ? `<div class="yr-theme"><small>Najčastejšie si riešil</small><b>${s.fav}</b></div>` : ''}
      ${s.best ? `<div class="yr-theme"><small>Najlepší si v</small><b>${s.best.name}</b><small>${s.best.pct} % úspešnosť</small></div>` : ''}
      ${!s.fav && !s.best ? '<p>Témy sa ukážu, keď vyriešiš viac úloh. 🙂</p>' : ''}` },
    { bg: 'g7', html: `<div class="yr-emoji">💰</div><div class="yr-kicker">Zarobil si</div>
      <div class="yr-duo"><div><div class="yr-big" data-count="${s.coins}">0</div><div class="yr-unit">🪙 mincí</div></div>
      <div><div class="yr-big" data-count="${s.diamonds}">0</div><div class="yr-unit">💎 diamantov</div></div></div>
      <p>🏅 Úspechy: <b>${s.ach}</b> / ${s.achAll}${s.cards ? ` · 🃏 Karty: <b>${s.cards}</b> / ${s.cardsAll}` : ''}</p>` },
    { bg: 'g8', html: `<div class="yr-kicker">Tvoj šachový typ je…</div>
      <div class="yr-type-ico">${type.icon}</div><h2 class="yr-type">${type.name}</h2><p>${type.text}</p>` },
    { bg: 'g9', final: true, html: summaryHtml(s, type, name) },
  ]
  return list
}

function summaryHtml(s, type, name) {
  const claimed = state.yearRecapClaimed
  return `<div class="yr-card">
      <div class="yr-card-head">♟️ Šachový rok <b>2026</b></div>
      <div class="yr-card-name">${name} · ${type.icon} ${type.name}</div>
      <div class="yr-card-grid">
        <div><b>${fmtNum(s.solved)}</b><small>úloh</small></div>
        <div><b>${timeText(s.secs)}</b><small>pri šachu</small></div>
        <div><b>${s.bestStreak}</b><small>najdlhšia séria</small></div>
        <div><b>${s.rating}</b><small>rating</small></div>
        <div><b>${fmtNum(s.coins)}</b><small>🪙 mincí</small></div>
        <div><b>${s.ach}</b><small>🏅 úspechov</small></div>
      </div>
    </div>
    <div class="yr-actions">
      <button data-yr="save">💾 Uložiť obrázok</button>
      ${claimed ? '<button disabled>✔ Odmena vyzdvihnutá</button>'
        : `<button class="yr-claim" data-yr="claim">🎁 Vyzdvihnúť ${REWARD.coins} 🪙 + ${REWARD.diamonds} 💎</button>`}
      <button data-yr="close">Zavrieť</button>
    </div>`
}

function escapeHtml(t) {
  return String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

// ---------- prehrávanie ----------

function render() {
  const el = $('yearRecap')
  const sl = slides[idx]
  el.innerHTML = `
    <div class="yr-bars">${slides.map((_, i) => `<span class="${i < idx ? 'done' : i === idx ? 'now' : ''}"><i style="animation-duration:${SLIDE_MS}ms"></i></span>`).join('')}</div>
    <button class="yr-close" data-yr="close" title="Zavrieť">✕</button>
    <div class="yr-slide ${sl.bg}">${sl.html}</div>
    ${sl.final ? '' : '<div class="yr-tap yr-tap-l" data-yr="prev"></div><div class="yr-tap yr-tap-r" data-yr="next"></div>'}`
  el.querySelectorAll('[data-count]').forEach(countUp)
  clearTimeout(timer)
  if (!sl.final) timer = setTimeout(next, SLIDE_MS)
  else markSeen()
}

function countUp(node) {
  const target = parseInt(node.dataset.count, 10) || 0
  const t0 = performance.now()
  const dur = Math.min(1600, 300 + target * 2)
  const step = now => {
    const p = Math.max(0, Math.min(1, (now - t0) / dur))
    node.textContent = fmtNum(target * (1 - Math.pow(1 - p, 3)))
    if (p < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}

function next() { if (idx < slides.length - 1) { idx++; render() } }
function prev() { if (idx > 0) { idx--; render() } }

export function openYearRecap() {
  if (!isRecapAvailable()) return
  ;['gamesMenuPanel', 'gamesMenuBackdrop'].forEach(id => { const n = $(id); if (n) n.classList.remove('open') })
  slides = buildSlides()
  idx = 0
  $('yearRecap').classList.add('open')
  document.body.classList.add('yr-lock')
  render()
}

function closeYearRecap() {
  clearTimeout(timer)
  $('yearRecap').classList.remove('open')
  document.body.classList.remove('yr-lock')
  updateEntry()
}

function markSeen() {
  if (state.yearRecapSeen) return
  state.yearRecapSeen = true
  saveAll()
}

function claim() {
  if (state.yearRecapClaimed) return
  state.yearRecapClaimed = true
  addCoins(REWARD.coins)
  addDiamonds(REWARD.diamonds, true)
  saveAll()
  launchConfetti(2500)
  slides = buildSlides()
  render()
}

// ---------- obrázok na uloženie ----------

function saveImage() {
  const s = computeStats()
  const type = chessType(s)
  const c = document.createElement('canvas')
  c.width = 1080; c.height = 1350
  const g = c.getContext('2d')
  const grad = g.createLinearGradient(0, 0, 1080, 1350)
  grad.addColorStop(0, '#4c1d95'); grad.addColorStop(0.5, '#be185d'); grad.addColorStop(1, '#f59e0b')
  g.fillStyle = grad; g.fillRect(0, 0, 1080, 1350)
  g.fillStyle = 'rgba(255,255,255,0.12)'
  for (let i = 0; i < 8; i++) for (let j = 0; j < 10; j++) if ((i + j) % 2) g.fillRect(i * 135, j * 135, 135, 135)
  g.fillStyle = '#fff'; g.textAlign = 'center'
  g.font = 'bold 64px Segoe UI, sans-serif'; g.fillText('♟ Šachový rok 2026', 540, 150)
  g.font = '44px Segoe UI, sans-serif'; g.fillText(state.profileName || 'Hráč', 540, 230)
  g.font = 'bold 52px Segoe UI, sans-serif'; g.fillText(`${type.icon} ${type.name}`, 540, 320)
  const cells = [
    [fmtNum(s.solved), 'úloh'], [timeText(s.secs), 'pri šachu'], [String(s.bestStreak), 'najdlhšia séria'],
    [String(s.rating), 'rating'], [fmtNum(s.coins), 'mincí'], [String(s.ach), 'úspechov'],
  ]
  cells.forEach(([v, l], i) => {
    const x = 90 + (i % 2) * 470, y = 400 + Math.floor(i / 2) * 270
    g.fillStyle = 'rgba(0,0,0,0.28)'; roundRect(g, x, y, 430, 230, 36); g.fill()
    g.fillStyle = '#fff'; g.font = 'bold 76px Segoe UI, sans-serif'; g.fillText(v, x + 215, y + 120)
    g.font = '38px Segoe UI, sans-serif'; g.fillText(l, x + 215, y + 185)
  })
  g.font = '34px Segoe UI, sans-serif'; g.fillStyle = 'rgba(255,255,255,0.85)'
  g.fillText('Šachové úlohy · fif01602.github.io/sahove-hadanky', 540, 1290)
  const a = document.createElement('a')
  a.href = c.toDataURL('image/png')
  a.download = 'moj-sachovy-rok-2026.png'
  a.click()
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath()
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r)
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath()
}

// ---------- vstupy: tlačidlo v Hrách + pozvánka na hlavnej stránke ----------

function updateEntry() {
  const on = isRecapAvailable()
  const btn = $('yearRecapBtn')
  if (btn) btn.style.display = on ? '' : 'none'
  const promo = $('yearRecapPromo')
  if (promo) promo.hidden = !on || state.yearRecapSeen
}

export function initYearRecap() {
  const el = $('yearRecap')
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-yr]')
    if (!b) return
    const a = b.dataset.yr
    if (a === 'next') next()
    else if (a === 'prev') prev()
    else if (a === 'close') closeYearRecap()
    else if (a === 'save') saveImage()
    else if (a === 'claim') claim()
  })
  document.addEventListener('keydown', e => {
    if (!el.classList.contains('open')) return
    if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); next() }
    else if (e.key === 'ArrowLeft') prev()
    else if (e.key === 'Escape') closeYearRecap()
  })
  updateEntry()
  onRelease(ID, updateEntry)
  setInterval(updateEntry, 60 * 1000) // po 31. 1. sa skryje
}
