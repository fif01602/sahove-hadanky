// 🗞️ ŠACHOVÉ NOVINY — píše ich admin v paneli (karta 🗞️ Noviny), hráči ich čítajú v okne.
//   { id, at, head, text, items: [{ icon, title, text }], tip, puzzle: { fen, moves, rating, theme } }
// Číslo novín = poradie podľa dátumu vydania. „📅 Čo príde“ sa doplní samo z kalendára.
// Nové číslo = karta na hlavnej stránke (kým si ho hráč neprečíta, najviac 3 dni).
// 🧩 Úloha z novín: prvé vyriešenie dá 🪙 15 (puzzle.js volá newsSolved()).
// localStorage 'news': { read: [id], solved: [id] }

import { state, saveAll } from './state.js'
import { game, board } from './game-instance.js'
import { removeHighlights, updateTurn, updateRating, startTimer } from './puzzle.js'
import { CALENDAR } from './event-calendar.js'
import { grantReward } from './promo.js'
import { showAchievementPopup } from './popup.js'
import { soundAchievement } from './audio.js'

export const NEWS_PUZZLE_REWARD = { coins: 15 }
const CARD_DAYS = 3
const ARCHIVE = 6

let news = []
let openId = null
const $ = id => document.getElementById(id)
const msOf = t => new Date(t).getTime()
const esc = t => String(t || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const para = t => esc(t).split(/\n+/).filter(Boolean).map(p => `<p>${p}</p>`).join('')
const mem = () => ({ read: [], solved: [], ...JSON.parse(localStorage.getItem('news') || '{}') })
const saveMem = v => localStorage.setItem('news', JSON.stringify({ read: v.read.slice(-30), solved: v.solved.slice(-30) }))

// vydané čísla od najnovšieho, s poradovým číslom
export function published(list = news, now = Date.now()) {
  const all = list.filter(n => msOf(n.at) <= now).sort((a, b) => msOf(a.at) - msOf(b.at))
  return all.map((n, i) => ({ ...n, no: i + 1 })).reverse()
}

export function setNews(list) {
  news = (list || []).filter(n => n && n.id && n.at && n.head)
  renderCard()
}

const DAYS = ['nedeľa', 'pondelok', 'utorok', 'streda', 'štvrtok', 'piatok', 'sobota']
const dateLabel = t => { const d = new Date(t); return `${DAYS[d.getDay()]} ${d.getDate()}. ${d.getMonth() + 1}. ${d.getFullYear()}` }

function upcomingHtml(now) {
  const next = CALENDAR.filter(e => msOf(e.start) > now).sort((a, b) => msOf(a.start) - msOf(b.start)).slice(0, 3)
  if (!next.length) return ''
  return `<div class="nw-box"><b>📅 Čo príde</b>${next.map(e => {
    const d = new Date(e.start)
    return `<span>${e.icon} ${esc(e.name)} · ${d.getDate()}. ${d.getMonth() + 1}.</span>`
  }).join('')}</div>`
}

// Celé noviny ako HTML (používa ho aj náhľad v admin paneli).
export function paperHtml(n, { preview = false } = {}) {
  const solved = mem().solved.includes(n.id)
  return `<article class="nw-paper">
    <header class="nw-mast"><div class="nw-title">🗞️ ŠACHOVÉ NOVINY</div>
      <div class="nw-issue">Číslo ${n.no || '?'} · ${dateLabel(n.at)}</div></header>
    <h2 class="nw-head">${esc(n.head)}</h2>
    <div class="nw-lead">${para(n.text)}</div>
    ${(n.items || []).length ? `<div class="nw-cols">${n.items.map(it => `<section class="nw-item"><h3>${esc(it.icon)} ${esc(it.title)}</h3>${para(it.text)}</section>`).join('')}</div>` : ''}
    ${n.puzzle ? `<div class="nw-box nw-puz"><b>🧩 Úloha z novín</b><span>Rating ${parseInt(n.puzzle.rating, 10) || '?'} · za prvé vyriešenie 🪙 ${NEWS_PUZZLE_REWARD.coins}</span>
      ${preview ? '<span class="nw-btn">▶ Vyriešiť</span>' : solved ? '<span>✅ Vyriešená</span>' : `<button class="nw-btn" data-nw="puzzle" data-id="${esc(n.id)}">▶ Vyriešiť</button>`}</div>` : ''}
    ${n.tip ? `<div class="nw-box nw-tip"><b>💡 Tip týždňa</b><span>${esc(n.tip)}</span></div>` : ''}
    ${upcomingHtml(Date.now())}
  </article>`
}

function renderCard() {
  const c = $('newsCard'), b = $('newsBtn')
  const list = published()
  if (b) b.style.display = list.length ? '' : 'none'
  if (!c) return
  const top = list[0], now = Date.now()
  const show = top && !mem().read.includes(top.id) && now - msOf(top.at) < CARD_DAYS * 86400000
  c.hidden = !show
  if (show) c.innerHTML = `<span>🗞️</span> Vyšli <b>Šachové noviny č. ${top.no}!</b> <i>Prečítaj si →</i>`
}

function renderModal() {
  const list = published().slice(0, ARCHIVE)
  const n = list.find(x => x.id === openId) || list[0]
  if (!n) return closeNews()
  const v = mem()
  if (!v.read.includes(n.id)) { v.read.push(n.id); saveMem(v) }
  $('newsModal').innerHTML = `
    <button class="nw-close" data-nw="close" title="Zavrieť">✕</button>
    ${paperHtml(n)}
    ${list.length > 1 ? `<div class="nw-arch">📚 Staršie čísla: ${list.map(x => `<button class="${x.id === n.id ? 'on' : ''}" data-nw="issue" data-id="${esc(x.id)}">č. ${x.no}</button>`).join('')}</div>` : ''}`
  renderCard()
}

export function openNews() {
  if (!published().length) return
  openId = null
  $('newsModal').classList.add('open')
  $('newsBackdrop').classList.add('open')
  renderModal()
}

export function closeNews() {
  $('newsModal').classList.remove('open')
  $('newsBackdrop').classList.remove('open')
}

const busyMode = () => state.puzzleRushMode || state.blunderMode || state.aiMode || state.bossMode ||
  state.mastersMode || state.dailyChallengeMode || state.trainingMode

function playPuzzle(id) {
  const n = news.find(x => x.id === id)
  if (!n || !n.puzzle) return
  closeNews()
  if (busyMode()) { $('status').innerHTML = '🧩 Na úlohu z novín najprv ukonči aktuálny režim (Rush, denná výzva…).'; return }
  const p = n.puzzle
  state.currentPuzzle = { fen: p.fen, moves: p.moves, rating: p.rating, theme: p.theme || '' }
  state.currentMoveIndex = 0
  state.hintUsedThisPuzzle = false
  state.hintTaken = false
  state.mistakeTaken = false
  state.solutionShown = false
  state.puzzleSolved = false
  game.load(p.fen)
  board.orientation(game.turn() === 'w' ? 'white' : 'black')
  board.position(game.fen(), true)
  removeHighlights()
  $('status').innerHTML = '🗞️ <b>Úloha z novín</b> — nájdi najlepší ťah!'
  $('refreshBtn').style.display = 'none'
  $('solutionBtn').style.display = 'none'
  updateTurn()
  updateRating()
  startTimer()
  window.scrollTo({ top: $('board').getBoundingClientRect().top + window.scrollY - 120, behavior: 'smooth' })
}

// Po vyriešení úlohy v bežnom režime.
export function newsSolved() {
  if (!state.currentPuzzle) return
  const n = news.find(x => x.puzzle && x.puzzle.fen === state.currentPuzzle.fen)
  const v = mem()
  if (!n || v.solved.includes(n.id)) return
  v.solved.push(n.id)
  saveMem(v)
  const got = grantReward(NEWS_PUZZLE_REWARD, id => id)
  saveAll()
  soundAchievement()
  showAchievementPopup({ title: '🗞️ Úloha z novín vyriešená!', label: '🧩 Výborne!', desc: got.join(' · ') })
}

export function initNews() {
  $('newsModal').addEventListener('click', e => {
    const b = e.target.closest('[data-nw]')
    if (!b) return
    if (b.dataset.nw === 'close') return closeNews()
    if (b.dataset.nw === 'issue') { openId = b.dataset.id; renderModal() }
    if (b.dataset.nw === 'puzzle') playPuzzle(b.dataset.id)
  })
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('newsModal').classList.contains('open')) closeNews() })
  setInterval(renderCard, 30000) // naplánované číslo sa ukáže samo
}
