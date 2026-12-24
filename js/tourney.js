// 🏆 TÝŽDENNÝ TURNAJ — bez servera.
// Každý týždeň (pondelok 00:00 → nedeľa 23:59) majú všetci hráči tých istých 20 úloh:
// seed sa odvodí z dátumu pondelka, takže výber z puzzles.json vyjde všade rovnako.
// Úlohy idú od ľahkých po ťažké (4 pásma × 5 úloh, za úlohu 1–4 body), na všetko je 10 minút.
// Počíta sa iba PRVÝ pokus v týždni — rozohraný pokus sa uloží priebežne, takže
// zatvorenie okna ani obnovenie stránky ho nezresetuje. Ďalšie hry sú len tréning.
// Výsledok sa zdieľa kódom ?turnaj=KÓD; kamaráti si kódy vložia a vidia spoločnú tabuľku.
// Mená kamarátov sa pamätajú natrvalo (tourneyBuddies) — každý týždeň sú v tabuľke
// a kým nepošlú nový výsledok, svieti pri nich „⏳ čaká sa“.

import { state, saveAll } from './state.js'
import { pieceImageUrl } from './game-instance.js'
import { addCoins, addDiamonds } from './coins.js'
import { soundCorrect, soundWrong, soundSolved } from './audio.js'
import { launchConfetti } from './confetti.js'
import { checkAchievements } from './achievements.js'
import { isUpdate1412Released, onUpdate1412Release } from './update-1412.js'
import { giveCard } from './album.js'
import { classTrack } from './class-challenge.js'
import { inviteParam } from './invite.js'

const SITE_URL = 'https://fif01602.github.io/sahove-hadanky/'
const TIME_LIMIT = 600 // sekúnd na celý turnaj
const TIERS = [ // 4 pásma × 5 úloh, od ľahkých po ťažké
  { icon: '🟢', lo: 600, hi: 1100, pts: 1 },
  { icon: '🟡', lo: 1100, hi: 1500, pts: 2 },
  { icon: '🟠', lo: 1500, hi: 1900, pts: 3 },
  { icon: '🔴', lo: 1900, hi: 2400, pts: 4 },
]
const PER_TIER = 5
const PUZZLES = TIERS.length * PER_TIER // 20
const MAX_SCORE = TIERS.reduce((a, t) => a + t.pts * PER_TIER, 0) // 50
const FINISH_BONUS = 10    // mince za odohraný turnaj (+ 1 minca za každý bod)
const RECORD_DIAMONDS = 3  // za prekonanie osobného rekordu
const HISTORY_MAX = 12

const $ = id => document.getElementById(id)
let run = null      // { practice, puzzles, i, results[], start, game, board, moveIndex, over }
let timerId = null
let flash = ''      // správa nad menu (napr. „pridaný výsledok kamaráta“)

export const isTourneyReleased = isUpdate1412Released

// ---------- týždeň ----------

const pad = n => String(n).padStart(2, '0')

function mondayOf(d = new Date()) {
  const m = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  m.setDate(m.getDate() - (m.getDay() + 6) % 7)
  return m
}

// kľúč týždňa = dátum pondelka, napr. „261214“ (rr mm dd)
function weekKey(d = new Date()) {
  const m = mondayOf(d)
  return `${pad(m.getFullYear() % 100)}${pad(m.getMonth() + 1)}${pad(m.getDate())}`
}

function weekLabel(key) {
  const m = new Date(2000 + +key.slice(0, 2), +key.slice(2, 4) - 1, +key.slice(4, 6))
  const e = new Date(m); e.setDate(e.getDate() + 6)
  return `${m.getDate()}. ${m.getMonth() + 1}. – ${e.getDate()}. ${e.getMonth() + 1}.`
}

function endsIn() {
  const end = mondayOf(); end.setDate(end.getDate() + 7)
  const t = Math.max(0, Math.floor((end - Date.now()) / 1000))
  const d = Math.floor(t / 86400), h = Math.floor(t % 86400 / 3600), m = Math.floor(t % 3600 / 60)
  return d ? `${d} d ${h} h` : h ? `${h} h ${m} min` : `${m} min`
}

// ---------- výber úloh ----------

function hashSeed(str) {
  let h = 2166136261
  for (const c of 'turnaj-' + str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) }
  return h >>> 0
}

function rng(seed) { // mulberry32
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pickPuzzles(key) {
  const rand = rng(hashSeed(key))
  const out = []
  for (const tier of TIERS) {
    const pool = state.allPuzzles.filter(p => {
      const r = parseInt(p.rating, 10)
      return r >= tier.lo && r < tier.hi && p.moves.length <= 5
    })
    const used = new Set()
    let n = 0
    while (n < PER_TIER && used.size < pool.length) {
      const k = Math.floor(rand() * pool.length)
      if (used.has(k)) continue
      used.add(k)
      out.push({ ...pool[k], tier })
      n++
    }
  }
  return out
}

const tierOf = i => TIERS[Math.floor(i / PER_TIER)]
const scoreOf = results => results.reduce((a, ok, i) => a + (ok ? tierOf(i).pts : 0), 0)

// ---------- kód výsledku ----------

// týždeň-body-vyriešené-sekundy-meno  (napr. 261214-37-15-412-Filip)
function encodeResult(t) {
  const name = (state.profileName || 'Hráč').replace(/[^\p{L}\p{N} _.]/gu, '').slice(0, 16) || 'Hráč'
  return `${t.week}-${t.score}-${t.solved}-${t.secs}-${encodeURIComponent(name)}`
}

function decodeResult(code) {
  const m = /^(\d{6})-(\d{1,2})-(\d{1,2})-(\d{1,3})-(.{1,80})$/.exec(code || '')
  if (!m) return null
  const score = +m[2], solved = +m[3], secs = +m[4]
  if (score > MAX_SCORE || solved > PUZZLES || secs > TIME_LIMIT || solved > score) return null
  let name
  try { name = decodeURIComponent(m[5]).replace(/[^\p{L}\p{N} _.]/gu, '').slice(0, 16) } catch { return null }
  if (!name) return null
  return { week: m[1], score, solved, secs, name }
}

// lepší = viac bodov, pri zhode kratší čas
const better = (a, b) => a.score - b.score || b.secs - a.secs

// ---------- tlačidlo / otvorenie ----------

export function updateTourneyButton() {
  const b = $('tourneyBtn')
  if (!b) return
  b.style.display = isTourneyReleased() ? '' : 'none'
  const t = state.tourney
  const fresh = !t || t.week !== weekKey()
  b.textContent = '🏆 Týždenný turnaj' + (isTourneyReleased() && fresh ? ' · 🆕' : '')
}

export function openTourney() {
  if (!isTourneyReleased()) return
  $('tourneyModal').classList.add('open')
  $('tourneyBackdrop').classList.add('open')
  renderMenu()
}

export function closeTourney() {
  if (run && !run.over && !run.practice) finish() // zatvorenie = koniec pokusu (počíta sa, čo stihol)
  stopTimer()
  run = null
  flash = ''
  $('tourneyModal').classList.remove('open')
  $('tourneyBackdrop').classList.remove('open')
  updateTourneyButton()
}

// Zavolá main.js po načítaní puzzles.json — ak prišiel odkaz ?turnaj=…, pridá výsledok kamaráta.
export function checkTourneyLink() {
  const code = new URLSearchParams(location.search).get('turnaj')
  if (!code || !isTourneyReleased()) return
  const url = new URL(location.href)
  url.searchParams.delete('turnaj')
  history.replaceState(null, '', url)
  addFriend(code)
  openTourney()
}

function addFriend(raw) {
  let code = (raw || '').trim()
  const m = /[?&]turnaj=([^&\s]+)/.exec(code)
  if (m) { try { code = decodeURIComponent(m[1]) } catch { /* nechaj tak */ } }
  const r = decodeResult(code)
  if (!r) { flash = '❌ Toto nevyzerá ako kód z turnaja.'; return false }
  const week = weekKey()
  if (r.week !== week) {
    flash = `⌛ Tento výsledok je z turnaja ${weekLabel(r.week)}, ktorý už skončil.`
    return false
  }
  if (code === (state.tourney && state.tourney.done && encodeResult(state.tourney))) {
    flash = '🙂 To je tvoj vlastný výsledok — pošli ho kamarátom.'
    return false
  }
  if (state.tourneyFriends.week !== week) state.tourneyFriends = { week, list: [] }
  const list = state.tourneyFriends.list.filter(f => f.name !== r.name)
  list.push({ name: r.name, score: r.score, solved: r.solved, secs: r.secs })
  state.tourneyFriends.list = list.slice(-30)
  if (!state.tourneyBuddies.includes(r.name)) state.tourneyBuddies = state.tourneyBuddies.concat(r.name).slice(-30)
  saveAll()
  flash = `✅ Pridaný výsledok: <b>${esc(r.name)}</b> — ${r.score} b.`
  return true
}

// ---------- menu ----------

const head = title => `
  <div class="mx-head">
    <h3>${title}</h3>
    <button class="mx-close" data-tn="close">✕</button>
  </div>`

const fmt = s => `${Math.floor(s / 60)}:${pad(s % 60)}`
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

function renderMenu() {
  const week = weekKey()
  const t = state.tourney && state.tourney.week === week ? state.tourney : null
  const played = t && t.done

  const mine = played ? `
    <div class="tn-mine">
      <div class="duel-final">${t.score}<small>/${MAX_SCORE} b.</small></div>
      <p>✅ ${t.solved}/${PUZZLES} úloh · ⏱ ${fmt(t.secs)}</p>
    </div>
    <div class="btn-row mx-buttons">
      <button class="mx-primary" data-tn="share">📤 Poslať výsledok kamarátom</button>
      <button data-tn="practice">🔁 Tréning (nepočíta sa)</button>
    </div>` : `
    <div class="tn-tiers">${TIERS.map(x => `<span>${x.icon} ${PER_TIER}× ${x.pts} b.</span>`).join('')}</div>
    <div class="btn-row mx-buttons">
      <button class="mx-primary" data-tn="start">▶ Začať turnaj</button>
    </div>
    <p class="tn-warn">⚠️ Počíta sa iba prvý pokus — keď začneš, hrá sa až do konca.</p>`

  $('tourneyModal').innerHTML = head('🏆 Týždenný turnaj') + `
    <p class="mx-intro">Tento týždeň majú <b>všetci hráči</b> tých istých <b>${PUZZLES} úloh</b> — od ľahkých po ťažké,
      na všetko <b>${fmt(TIME_LIMIT)}</b>. Ťažšie úlohy dávajú viac bodov.</p>
    <div class="tn-week">📅 ${weekLabel(week)} · ⏳ končí o ${endsIn()}</div>
    ${flash ? `<p class="mx-result">${flash}</p>` : ''}
    ${mine}
    <div class="quest-group-label">Tabuľka kamarátov</div>
    ${leaderboard(t)}
    <p class="tn-label">Kamarát ti poslal svoj výsledok? Vlož ho sem:</p>
    <div class="duel-code">
      <input id="tnCodeInput" placeholder="Vlož odkaz od kamaráta" autocomplete="off">
      <button data-tn="add">Pridať</button>
    </div>
    <details class="tn-help">
      <summary>❓ Ako porovnať výsledky s kamarátmi</summary>
      <ol>
        <li>Odohraj turnaj a klikni <b>📤 Poslať výsledok kamarátom</b>.</li>
        <li>Správu s odkazom pošli kamarátom (Messenger, WhatsApp…). Dostanú tie isté úlohy.</li>
        <li>Keď turnaj odohrajú, pošlú ti svoj odkaz. Klikni naň alebo ho vlož do políčka vyššie.</li>
        <li>Appka si kamarátov zapamätá — každý týždeň ich uvidíš v tabuľke. Kým nepošlú nový výsledok, svieti pri nich ⏳.</li>
      </ol>
      <p>Výsledky sa posielajú len cez odkazy, appka nemá server — nikam sa nič neodosiela.</p>
    </details>
    ${history()}
    <div class="duel-stats">🏆 Turnajov: ${state.tourneysPlayed} · ⭐ Rekord: ${state.tourneyBest} b.</div>`
  flash = ''
}

function leaderboard(t) {
  const week = weekKey()
  const results = state.tourneyFriends.week === week ? state.tourneyFriends.list : []
  const rows = results.map(f => ({ ...f }))
  if (t && t.done) rows.push({ name: 'Ty', score: t.score, solved: t.solved, secs: t.secs, me: true })
  rows.sort((a, b) => better(b, a))
  const waiting = state.tourneyBuddies.filter(n => !results.some(f => f.name === n))
  if (!(t && t.done)) waiting.unshift(null) // null = ja, ešte som nehral
  if (!rows.length && waiting.length <= 1) {
    return '<p class="tn-empty">Zatiaľ tu nikto nie je. Pošli kamarátom svoj výsledok a ich odkazy vlož nižšie — appka si ich zapamätá a každý týždeň budú v tabuľke.</p>'
  }
  return `<div class="tn-table">${rows.map((r, i) => `
    <div class="tn-row ${r.me ? 'me' : ''}">
      <span class="tn-pos">${['🥇', '🥈', '🥉'][i] || i + 1 + '.'}</span>
      <span class="tn-name">${esc(r.name)}</span>
      <span class="tn-score">${r.score} b.</span>
      <span class="tn-time">${r.solved}/${PUZZLES} · ${fmt(r.secs)}</span>
    </div>`).join('')}${waiting.map(n => `
    <div class="tn-row wait ${n === null ? 'me' : ''}">
      <span class="tn-pos">⏳</span>
      <span class="tn-name">${n === null ? 'Ty' : esc(n)}</span>
      <span class="tn-time">${n === null ? 'ešte si nehral' : 'čaká sa'}</span>
      ${n === null ? '<span></span>' : `<button class="tn-del" data-tn="del" data-name="${esc(n)}" title="Odstrániť z tabuľky">✕</button>`}
    </div>`).join('')}</div>`
}

function history() {
  const past = state.tourneyHistory.filter(h => h.week !== weekKey())
  if (!past.length) return ''
  return `<div class="quest-group-label">Minulé turnaje</div>
    <div class="tn-table">${past.slice(-5).reverse().map(h => `
      <div class="tn-row">
        <span class="tn-name">${weekLabel(h.week)}</span>
        <span class="tn-score">${h.score} b.</span>
        <span class="tn-time">${h.solved}/${PUZZLES} · ${fmt(h.secs)}</span>
      </div>`).join('')}</div>`
}

// ---------- hra ----------

function startRun(practice) {
  const week = weekKey()
  const puzzles = pickPuzzles(week)
  if (puzzles.length < PUZZLES) {
    $('tourneyModal').innerHTML = head('🏆 Týždenný turnaj') + '<p>Úlohy sa ešte načítavajú, skús to o chvíľu.</p>'
    return
  }
  if (!practice) {
    if (state.tourney && state.tourney.week === week) return renderMenu() // pokus už bol
    state.tourney = { week, start: Date.now(), results: [], done: false, score: 0, solved: 0, secs: 0 }
    saveAll()
  }
  run = { practice, puzzles, i: 0, results: [], start: Date.now(), over: false }
  const m = $('tourneyModal')
  m.innerHTML = head(practice ? '🔁 Tréning turnaja' : '🏆 Týždenný turnaj') + `
    <div class="ct-bar">
      <span id="tnProgress"></span>
      <span id="tnPoints"></span>
      <span id="tnTimer" class="duel-timer">⏱ ${fmt(TIME_LIMIT)}</span>
    </div>
    <div id="tnDots" class="duel-dots tn-dots"></div>
    <div class="mx-board-wrap"><div id="tnBoard"></div></div>
    <p id="tnStatus" class="mx-result"></p>
    <div class="btn-row mx-buttons"><button data-tn="skip">⏭ Preskočiť úlohu</button></div>`
  $('tnBoard').style.width = Math.min(380, m.clientWidth - 40) + 'px'
  run.board = Chessboard('tnBoard', {
    draggable: true,
    pieceTheme: p => pieceImageUrl(p),
    onDragStart: (src, piece) => canMove() && piece[0] === run.game.turn(),
    onDrop: handleDrop,
    onSnapEnd: () => run && run.board.position(run.game.fen(), false),
  })
  loadPuzzle()
  stopTimer()
  timerId = setInterval(tick, 250)
}

function elapsed() { return Math.min(TIME_LIMIT, Math.floor((Date.now() - run.start) / 1000)) }

function tick() {
  if (!run || run.over) return stopTimer()
  const left = TIME_LIMIT - elapsed()
  const t = $('tnTimer')
  if (t) {
    t.textContent = '⏱ ' + fmt(left)
    t.classList.toggle('low', left <= 30)
  }
  if (left <= 0) finish()
}

function stopTimer() { clearInterval(timerId); timerId = null }

function renderProgress() {
  const tier = tierOf(Math.min(run.i, PUZZLES - 1))
  $('tnProgress').textContent = `Úloha ${Math.min(run.i + 1, PUZZLES)}/${PUZZLES} · ${tier.icon} ${tier.pts} b.`
  $('tnPoints').textContent = `⭐ ${scoreOf(run.results)} b.`
  $('tnDots').innerHTML = Array.from({ length: PUZZLES }, (_, k) =>
    `<span class="duel-dot ${run.results[k] === true ? 'ok' : run.results[k] === false ? 'bad' : k === run.i ? 'cur' : ''}"></span>`).join('')
}

function loadPuzzle() {
  const p = run.puzzles[run.i]
  run.game = new Chess(p.fen)
  run.moveIndex = 0
  clearSelection()
  run.board.orientation(run.game.turn() === 'w' ? 'white' : 'black')
  run.board.position(p.fen, false)
  highlight(null, null)
  setStatus(`${run.game.turn() === 'w' ? '⚪ Biely' : '⚫ Čierny'} je na ťahu — nájdi najlepší ťah!`)
  renderProgress()
}

const canMove = () => run && !run.over && run.game && run.moveIndex % 2 === 0
const sqEl = sq => document.querySelector('#tnBoard .square-' + sq)
function setStatus(h) { const el = $('tnStatus'); if (el) el.innerHTML = h }

function highlight(from, to) {
  document.querySelectorAll('#tnBoard .square-55d63').forEach(el => { el.style.background = '' })
  ;[from, to].forEach(sq => { const el = sq && sqEl(sq); if (el) el.style.background = '#f7ec74' })
}

let selected = null
function clearSelection() {
  selected = null
  document.querySelectorAll('#tnBoard .move-dot, #tnBoard .move-dot-capture').forEach(el => el.remove())
  document.querySelectorAll('#tnBoard .square-selected').forEach(el => el.classList.remove('square-selected'))
}

function select(sq) {
  clearSelection()
  selected = sq
  const el = sqEl(sq)
  if (el) el.classList.add('square-selected')
  run.game.moves({ square: sq, verbose: true }).forEach(m => {
    const t = sqEl(m.to)
    if (!t) return
    const dot = document.createElement('div')
    dot.className = m.captured ? 'move-dot-capture' : 'move-dot'
    t.appendChild(dot)
  })
}

function handleDrop(from, to) {
  if (to === from) {
    const was = selected === from
    clearSelection()
    if (!was) select(from)
    return 'snapback'
  }
  clearSelection()
  if (to === 'offboard') return 'snapback'
  return playerMove(from, to)
}

function handleClick(e) {
  const el = e.target.closest('#tnBoard [data-square]')
  if (!el || !canMove()) return
  const sq = el.dataset.square
  const piece = run.game.get(sq)
  if (piece && piece.color === run.game.turn()) {
    if (selected === sq) clearSelection()
    else select(sq)
    return
  }
  if (!selected) return
  const from = selected
  clearSelection()
  if (playerMove(from, sq) !== 'snapback') run.board.position(run.game.fen(), true)
}

function playerMove(from, to) {
  const p = run.puzzles[run.i]
  const expected = p.moves[run.moveIndex]
  const mv = run.game.move({ from, to, promotion: expected.length === 5 ? expected[4] : 'q' })
  if (!mv) return 'snapback'
  const uci = mv.from + mv.to + (mv.promotion || '')
  // Mat iným ťahom je tiež správne riešenie.
  if (uci !== expected && !run.game.in_checkmate()) {
    run.game.undo()
    soundWrong()
    return nextPuzzle(false, '❌ Nesprávny ťah — ide sa ďalej.')
  }
  highlight(mv.from, mv.to)
  run.moveIndex++
  if (run.moveIndex >= p.moves.length || run.game.in_checkmate()) {
    soundSolved()
    return nextPuzzle(true, `✅ Správne! +${tierOf(run.i).pts} b.`)
  }
  soundCorrect()
  const reply = p.moves[run.moveIndex]
  const idx = run.i
  setTimeout(() => {
    if (!run || run.over || run.i !== idx) return
    const r = run.game.move({ from: reply.slice(0, 2), to: reply.slice(2, 4), promotion: reply[4] })
    run.moveIndex++
    run.board.position(run.game.fen(), true)
    if (r) highlight(r.from, r.to)
  }, 300)
}

function nextPuzzle(ok, msg) {
  run.results[run.i] = ok
  run.i++
  if (!run.practice) { // priebežne ukladať — obnovenie stránky pokus nezresetuje
    state.tourney.results = run.results.slice()
    saveAll()
  }
  setStatus(msg)
  if (run.i >= PUZZLES) { finish(); return 'snapback' }
  const idx = run.i
  setTimeout(() => { if (run && !run.over && run.i === idx) loadPuzzle() }, ok ? 500 : 700)
  renderProgress()
  return ok ? undefined : 'snapback'
}

// ---------- koniec ----------

// Uzavrie ostrý pokus: body, odmeny, história. Vráti { coins, diamonds, record }.
function settle(t, results, secs) {
  t.results = results.slice()
  t.score = scoreOf(results)
  t.solved = results.filter(Boolean).length
  t.secs = secs
  t.done = true
  const prevBest = state.tourneyBest
  const record = state.tourneysPlayed > 0 && t.score > prevBest
  state.tourneysPlayed++
  state.tourneyBest = Math.max(prevBest, t.score)
  if (t.solved === PUZZLES) state.tourneyPerfect++
  state.tourneyHistory = state.tourneyHistory.filter(h => h.week !== t.week)
    .concat({ week: t.week, score: t.score, solved: t.solved, secs: t.secs }).slice(-HISTORY_MAX)
  const coins = t.score + FINISH_BONUS
  addCoins(coins)
  if (record) addDiamonds(RECORD_DIAMONDS)
  saveAll()
  checkAchievements()
  giveCard('🏆 Za Týždenný turnaj') // 🃏 karta do albumu
  classTrack('tourney', { score: t.score }) // 🏫 triedne výzvy
  return { coins, diamonds: record ? RECORD_DIAMONDS : 0, record }
}

function finish() {
  if (!run || run.over) return
  run.over = true
  stopTimer()
  const secs = elapsed()
  const results = run.results.concat(Array(PUZZLES - run.results.length).fill(false))
  const score = scoreOf(results)
  const solved = results.filter(Boolean).length
  let reward = ''
  if (!run.practice) {
    const r = settle(state.tourney, results, secs)
    reward = `<p>🪙 +${r.coins}${r.diamonds ? ` · 💎 +${r.diamonds} za nový rekord!` : ''}</p>`
    if (r.record || solved === PUZZLES) launchConfetti(2000)
  }
  $('tourneyModal').innerHTML = head(run.practice ? '🔁 Koniec tréningu' : '🏆 Koniec turnaja') + `
    <div class="duel-final">${score}<small>/${MAX_SCORE} b.</small></div>
    <p>✅ ${solved}/${PUZZLES} úloh · ⏱ ${fmt(secs)}</p>
    ${reward}
    <div class="duel-dots tn-dots">${results.map(r => `<span class="duel-dot ${r ? 'ok' : 'bad'}"></span>`).join('')}</div>
    ${run.practice
      ? '<p class="mx-intro">Tréning sa do turnaja nepočíta — tvoj výsledok ostáva z prvého pokusu.</p>'
      : '<p class="mx-intro">Pošli výsledok kamarátom — dostanú tie isté úlohy a ich kódy si vložíš do tabuľky.</p>'}
    <div class="btn-row mx-buttons">
      ${run.practice ? '' : '<button class="mx-primary" data-tn="share">📤 Poslať výsledok</button>'}
      <button data-tn="menu">🏆 Tabuľka</button>
    </div>
    <p id="tnMsg" class="mx-result"></p>`
}

// Rozohraný ostrý pokus z minulej návštevy (zatvorená karta, obnovená stránka) → uzavrieť.
function settleInterrupted() {
  const t = state.tourney
  if (!t || t.done) return
  const results = (t.results || []).concat(Array(PUZZLES).fill(false)).slice(0, PUZZLES)
  const secs = Math.min(TIME_LIMIT, Math.max(0, Math.floor((Date.now() - t.start) / 1000)))
  settle(t, results, secs)
}

async function share() {
  const t = state.tourney
  if (!t || !t.done) return
  const text = `🏆 Týždenný turnaj (${weekLabel(t.week)}): ${t.score}/${MAX_SCORE} b. · ${t.solved}/${PUZZLES} úloh za ${fmt(t.secs)}\n` +
    `Zahraj si tie isté úlohy a porovnajme sa: ${SITE_URL}?turnaj=${encodeResult(t)}${inviteParam()}`
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ text }); return } catch (e) { if (e.name === 'AbortError') return }
  }
  const msg = $('tnMsg') || null
  try {
    await navigator.clipboard.writeText(text)
    if (msg) msg.textContent = '✅ Skopírované — vlož to kamarátom do správy.'
    else { flash = '✅ Skopírované — vlož to kamarátom do správy.'; renderMenu() }
  } catch {
    window.prompt('Skopíruj výsledok (Ctrl+C):', text)
  }
}

export function initTourney() {
  settleInterrupted()
  updateTourneyButton()
  onUpdate1412Release(updateTourneyButton)
  $('tourneyModal').addEventListener('click', e => {
    if (e.target.closest('#tnBoard')) return handleClick(e)
    const b = e.target.closest('[data-tn]')
    if (!b) return
    const a = b.dataset.tn
    if (a === 'close') closeTourney()
    else if (a === 'menu') { stopTimer(); run = null; renderMenu() }
    else if (a === 'start') startRun(false)
    else if (a === 'practice') startRun(true)
    else if (a === 'share') share()
    else if (a === 'add') { addFriend($('tnCodeInput').value); renderMenu() }
    else if (a === 'del') {
      const n = b.dataset.name
      state.tourneyBuddies = state.tourneyBuddies.filter(x => x !== n)
      saveAll()
      flash = `🗑 ${esc(n)} odstránený z tabuľky.`
      renderMenu()
    }
    else if (a === 'skip' && run && !run.over) nextPuzzle(false, '⏭ Preskočené.')
  })
  $('tourneyModal').addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.id === 'tnCodeInput') { addFriend(e.target.value); renderMenu() }
  })
}
