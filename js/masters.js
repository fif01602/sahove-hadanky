// EXPLORING MASTERS — rozbor partií majstrov. Partia sa prehráva ťah po ťahu
// (◀ ▶ alebo automaticky ▶▶) a na kľúčových miestach sa zastaví: hráč musí
// sám nájsť ťah, ktorý zahral majster — alebo, kde sa majster pomýlil, nájsť
// lepší ťah ako on. 3 pokusy (po 2. chybe nápoveda, po 3. sa ťah ukáže).
// Za zastavenia 🪙, za partiu 1–3 ⭐.
//
// Vydanie 6. 1. 2027 o 20:00. Náhľad lokálne: localhost:53219/index.html?masters=1
// (&unlock=1 odomkne všetkých majstrov na skúšanie)

import { state, saveAll } from './state.js'
import { game, board } from './game-instance.js'
import { removeHighlights, highlightMove, updateTurn, applyFilter, loadRandomPuzzle } from './puzzle.js'
import { addCoins } from './coins.js'
import { checkAchievements } from './achievements.js'
import { soundCorrect, soundWrong, soundSolved } from './audio.js'
import { launchConfetti } from './confetti.js'
import { showAchievementPopup } from './popup.js'
import { claimMasteryRewards, masteryPassHtml } from './mastery-pass.js'
import { clearBoardSelection } from './board-input.js'
import { MASTERS } from './masters-data.js'
import { quizHtml, quizAfterRender, handleQuizClick } from './masters-quiz.js'
import { WEEKLY_GAMES } from './weekly-games-data.js'
import { addPassStars, trackEventTask, weeklyGameFinished, openMastersEvent } from './masters-event.js'
import { valEarn } from './valentin.js'

export const MASTERS_RELEASE = '2027-01-06T20:00:00'
const MAX_TRIES = 3
const STOP_POINTS = [3, 2, 1]  // body za 1./2./3. pokus (odhalený ťah = 0)
const STOP_COINS = [5, 3, 1]   // mince za 1./2./3. pokus (len pri prvom dohraní partie)
const AUTO_MS = 1300

let master = null   // aktuálny majster
let current = null  // aktuálna partia
let ply = 0         // koľko ťahov partie je na doske
let results = {}    // { indexZastavenia: počet pokusov (1–3) alebo 0 = odhalené }
let tries = 0       // zlé pokusy na aktuálnom zastavení
let autoTimer = null
let comment = ''
let expandedId = null // majster, ktorého partie sú v zozname rozbalené
let gameDone = false // partia už bola v tomto prechode dohraná (aby sa odmeny nedávali znova)

// ---------- vydanie ----------

export function isMastersReleased() {
  const local = location.hostname === 'localhost' || location.hostname === '127.0.0.1'
  if (local) {
    const p = new URLSearchParams(location.search).get('masters')
    if (p === '1') localStorage.setItem('mastersPreview', '1')
    if (p === '0') localStorage.removeItem('mastersPreview')
    // ?unlock=1 → odomkne všetkých majstrov na skúšanie (unlock=0 vráti zámky)
    const u = new URLSearchParams(location.search).get('unlock')
    if (u === '1') localStorage.setItem('mastersUnlockAll', '1')
    if (u === '0') localStorage.removeItem('mastersUnlockAll')
  }
  return Date.now() >= new Date(MASTERS_RELEASE).getTime() || localStorage.getItem('mastersPreview') === '1'
}

export function initMasters() {
  document.getElementById('mastersBtn').style.display = isMastersReleased() ? '' : 'none'
  claimMasteryRewards() // dorovná odmeny, ak by sa niekedy nepripísali
  document.getElementById('mastersModal').addEventListener('click', e => {
    const q = e.target.closest('[data-quiz]')
    if (q) { if (handleQuizClick(q)) renderPicker(); return }
    const el = e.target.closest('[data-masters]')
    if (!el) return
    if (el.dataset.masters === 'close') closeMastersPicker()
    else if (el.dataset.masters === 'tab') { pickerTab = el.dataset.tab; renderPicker() }
    else if (el.dataset.masters === 'master') {
      if (!isUnlocked(MASTERS.find(m => m.id === el.dataset.id))) return
      // klik na majstra rozbalí/zbalí zoznam jeho partií
      expandedId = expandedId === el.dataset.id ? null : el.dataset.id
      renderPicker()
    }
    else if (el.dataset.masters === 'game') startGame(el.dataset.id)
  })
  document.getElementById('mastersInfo').addEventListener('click', e => {
    const el = e.target.closest('[data-mctl]')
    if (!el) return
    const a = el.dataset.mctl
    if (a === 'prev') { stopAuto(); goTo(ply - 1) }
    else if (a === 'next') { stopAuto(); stepForward() }
    else if (a === 'start') { stopAuto(); goTo(0) }
    else if (a === 'auto') toggleAuto()
    else if (a === 'ply') { stopAuto(); goTo(parseInt(el.dataset.ply, 10)) }
    else if (a === 'replay') startGame(current.id)
    else if (a === 'list') {
      const weekly = !master.id
      if (!weekly) expandedId = master.id
      exitMastersGame()
      if (weekly) openMastersEvent()
      else openMastersPicker()
    }
    else if (a === 'exit') exitMastersGame()
  })
  // šípky ← → na prehrávanie
  document.addEventListener('keydown', e => {
    if (!state.mastersMode || e.target.closest('input, textarea')) return
    if (e.key === 'ArrowLeft') { e.preventDefault(); stopAuto(); goTo(ply - 1) }
    if (e.key === 'ArrowRight') { e.preventDefault(); stopAuto(); stepForward() }
  })
}

// ---------- výber majstra a partie ----------

export function openMastersPicker() {
  if (!isMastersReleased()) return
  if (state.dailyChallengeMode || state.puzzleRushMode || state.trainingMode || state.blunderMode || state.aiMode || state.bossMode) return
  document.getElementById('mastersModal').classList.add('open')
  document.getElementById('mastersBackdrop').classList.add('open')
  renderPicker()
}

export function closeMastersPicker() {
  document.getElementById('mastersModal').classList.remove('open')
  document.getElementById('mastersBackdrop').classList.remove('open')
}

const progress = id => state.mastersProgress[id] || { stars: 0, completed: false }

// 🎓 Mastery bod: za majstra, v ktorého partiách máš spolu aspoň MASTERY_STARS ⭐
// (z 30 možných). Body sa zatiaľ len zbierajú — využije ich veľké Mastery neskôr.
const MASTERY_STARS = 25
const masterStars = m => m.games.reduce((s, g) => s + progress(g.id).stars, 0)

function checkMastery(m) {
  if (!m || !m.id || state.masteryClaimed.includes(m.id) || masterStars(m) < MASTERY_STARS) return
  state.masteryClaimed.push(m.id)
  saveAll()
  const got = claimMasteryRewards()
  launchConfetti(3000)
  showAchievementPopup({
    title: '🎓 Mastery bod! · úroveň ' + state.masteryClaimed.length,
    label: m.icon + ' ' + m.name,
    desc: got.length ? 'Odmena: ' + got.join(', ') : 'Získal si ' + MASTERY_STARS + '+ ⭐ v partiách tohto majstra',
  })
}

// Hviezdičky zo všetkých partií všetkých majstrov — nimi sa odomykajú ďalší majstri
export function totalMasterStars() {
  return MASTERS.reduce((sum, m) => sum + m.games.reduce((s, g) => s + progress(g.id).stars, 0), 0)
}

// unlockStars v dátach majstra = koľko ⭐ (spolu) treba na jeho odomknutie
const unlockAllForTesting = () =>
  (location.hostname === 'localhost' || location.hostname === '127.0.0.1') && localStorage.getItem('mastersUnlockAll') === '1'
const isUnlocked = m => unlockAllForTesting() || totalMasterStars() >= (m.unlockStars || 0)
const starsHtml = n => '⭐'.repeat(n) + '<span class="ms-star-empty">' + '☆'.repeat(3 - n) + '</span>'

let pickerTab = 'masters'

function renderPicker() {
  const modal = document.getElementById('mastersModal')
  const tabs = `
    <div class="ms-tabs">
      <button class="ms-tab ${pickerTab === 'masters' ? 'active' : ''}" data-masters="tab" data-tab="masters">♟ Majstri</button>
      <button class="ms-tab ${pickerTab === 'mastery' ? 'active' : ''}" data-masters="tab" data-tab="mastery">🎓 Mastery pass</button>
      <button class="ms-tab ${pickerTab === 'quiz' ? 'active' : ''}" data-masters="tab" data-tab="quiz">❓ Kto to zahral?</button>
    </div>`
  const head = `
    <div class="ms-head"><div class="ms-title">♟ Exploring Masters</div>
      <button class="ms-close" data-masters="close">✕</button></div>${tabs}`
  if (pickerTab === 'mastery') {
    modal.innerHTML = head + masteryPassHtml(MASTERS.length)
    return
  }
  if (pickerTab === 'quiz') {
    modal.innerHTML = head + quizHtml()
    quizAfterRender()
    return
  }
  modal.innerHTML = head + `
    <p class="ms-intro">Prehraj si partie veľkých majstrov a na kľúčových miestach skús nájsť ich ťah. Klikni na majstra a vyber si partiu.</p>
    <div class="ms-total">Tvoje hviezdičky: ⭐ ${totalMasterStars()} <span>— odomykajú ďalších majstrov</span></div>
    <div class="ms-total ms-mastery-total">🎓 Mastery body: ${state.masteryClaimed.length} <span>— získaš ich za ${MASTERY_STARS}+ ⭐ v partiách jedného majstra</span></div>
    <div class="ms-masters">${MASTERS.map(masterHtml).join('')}</div>
    <p class="ms-soon">Ďalší majstri pribudnú čoskoro…</p>`
}

function masterHtml(m) {
  if (!isUnlocked(m)) {
    const missing = m.unlockStars - totalMasterStars()
    return `
      <div class="ms-master-block locked">
        <div class="ms-master ms-master-locked">
          <span class="ms-master-icon">🔒</span>
          <span class="ms-master-name">${m.name}</span>
          <span class="ms-master-sub">Odomkne sa pri ${m.unlockStars} ⭐ · chýba ti ešte ${missing} ⭐</span>
        </div>
      </div>`
  }
  const stars = masterStars(m)
  const mastered = state.masteryClaimed.includes(m.id)
  const open = expandedId === m.id
  return `
    <div class="ms-master-block ${open ? 'open' : ''}">
      <button class="ms-master" data-masters="master" data-id="${m.id}">
        <span class="ms-master-icon">${m.icon}</span>
        <span class="ms-master-name">${m.name}</span>
        <span class="ms-master-sub">${m.years} · ${m.games.length} partií · ${mastered ? '<b class="ms-mastery on">🎓 Mastery</b>' : `<span class="ms-mastery">🎓 pri ${MASTERY_STARS} ⭐</span>`}</span>
        <span class="ms-master-stars">⭐ ${stars} / ${m.games.length * 3} <span class="ms-chevron">${open ? '▲' : '▼'}</span></span>
      </button>
      ${open ? `
        <p class="ms-bio">${m.bio}</p>
        <div class="ms-games">${m.games.map(g => `
          <button class="ms-game ${progress(g.id).completed ? 'done' : ''}" data-masters="game" data-id="${g.id}">
            <span class="ms-game-title">${g.title}</span>
            <span class="ms-game-sub">${g.white} – ${g.black} · ${g.year} · ${g.result}</span>
            <span class="ms-game-info">${g.stops.length} zastavení · hráš za ${g.master === 'w' ? 'bielych' : 'čiernych'}</span>
            <span class="ms-game-stars">${starsHtml(progress(g.id).stars)}</span>
          </button>`).join('')}
        </div>` : ''}
    </div>`
}

// ---------- partia ----------

function startGame(id) {
  for (const m of MASTERS) {
    const g = m.games.find(g => g.id === id)
    if (g) { master = m; current = g }
  }
  // partia týždňa (event Majstri šachu) — nepatrí žiadnemu majstrovi zo zoznamu
  const w = WEEKLY_GAMES.find(g => g.id === id)
  if (w) { master = { id: null, short: w.short }; current = w }
  closeMastersPicker()
  stopAuto()
  state.mastersMode = true
  results = {}
  tries = 0
  gameDone = false
  comment = current.intro

  document.getElementById('mastersInfo').style.display = 'block'
  document.body.classList.add('masters-active')
  ;['normalActions'].forEach(id => { document.getElementById(id).style.display = 'none' })
  ;['dailyBtn', 'rushBtn', 'survivalBtn', 'trainingBtn', 'blunderBtn', 'aiBtn', 'bossBtn', 'mastersBtn'].forEach(id => {
    const el = document.getElementById(id)
    if (el) el.style.display = 'none'
  })
  ;['stats', 'ratingGraph', 'achievementsPanel', 'historyPanel', 'favoritesPanel'].forEach(id => {
    document.getElementById(id).style.display = 'none'
  })
  document.getElementById('status').innerHTML = ''
  board.orientation(current.master === 'w' ? 'white' : 'black')
  goTo(0, false)
}

const stopIndexAt = p => current.stops.findIndex(s => s.ply === p)
const atOpenStop = () => {
  const i = stopIndexAt(ply)
  return i >= 0 && !(i in results)
}

function uciToMove(uci) {
  return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q' }
}

function goTo(target, animate = true) {
  target = Math.max(0, Math.min(current.moves.length, target))
  // dopredu sa nedá preskočiť cez nevyriešené zastavenie
  for (let p = ply; p < target; p++) {
    const i = stopIndexAt(p)
    if (i >= 0 && !(i in results)) { target = p; break }
  }
  clearBoardSelection()
  game.reset()
  for (let p = 0; p < target; p++) game.move(uciToMove(current.moves[p]))
  ply = target
  board.position(game.fen(), animate)
  removeHighlights()
  if (ply > 0) {
    const last = current.moves[ply - 1]
    highlightMove(last.slice(0, 2), last.slice(2, 4))
  }
  updateTurn()
  if (atOpenStop()) {
    stopAuto()
    tries = 0
    comment = current.stops[stopIndexAt(ply)].type === 'mistake'
      ? `⚠️ <b>Pozor — tu sa ${master.short} pomýlil!</b> Nájdeš lepší ťah, než zahral on? Máš ${MAX_TRIES} pokusy.`
      : `🛑 <b>Kľúčový moment!</b> Ako tu zahral ${master.short}? Nájdi jeho ťah — máš ${MAX_TRIES} pokusy.`
  }
  renderInfo()
}

function stepForward() {
  if (atOpenStop() || ply >= current.moves.length) return
  goTo(ply + 1)
  if (ply >= current.moves.length) finishGame()
}

function toggleAuto() {
  if (autoTimer) { stopAuto(); renderInfo(); return }
  if (atOpenStop() || ply >= current.moves.length) return
  autoTimer = setInterval(() => {
    if (atOpenStop() || ply >= current.moves.length) { stopAuto(); renderInfo(); return }
    stepForward()
  }, AUTO_MS)
  stepForward()
  renderInfo()
}

function stopAuto() {
  clearInterval(autoTimer)
  autoTimer = null
}

// ---------- ťah hráča na zastavení ----------

// Volá puzzle.js onDragStart — ťahať sa dá len na zastavení, za stranu majstra
export function mastersCanMove() {
  return state.mastersMode && atOpenStop() && game.turn() === current.master
}

// Volá puzzle.js onDrop v režime majstrov
export function handleMastersMove(source, target) {
  if (!mastersCanMove()) return 'snapback'
  const expected = current.moves[ply]
  const i = stopIndexAt(ply)
  const stop = current.stops[i]
  const isMistake = stop.type === 'mistake'
  const move = game.move({ from: source, to: target, promotion: 'q' })
  if (!move) return 'snapback'
  const played = move.from + move.to
  // pri chybe majstra sa uzná ktorýkoľvek z (takmer) najlepších ťahov
  const correct = isMistake
    ? stop.accept.some(u => u.slice(0, 4) === played)
    : played === expected.slice(0, 4)
  const masterSan = current.san[ply]

  if (correct) {
    results[i] = tries + 1
    soundCorrect()
    if (isMistake) {
      // tvoj lepší ťah chvíľu ostane na doske, potom sa partia vráti k tomu, čo hral majster
      comment = `💪 <b>Lepšie ako ${master.short}!</b> Tvoj ťah <b>${move.san}</b> je silnejší. ` +
        `${master.short} tu zahral <b>${masterSan}</b>, čo bola chyba — pozri, ako partia pokračovala.`
      renderInfo()
      const at = ply
      setTimeout(() => {
        if (!state.mastersMode || ply !== at) return
        goTo(ply + 1)
        if (ply >= current.moves.length) finishGame()
      }, 1800)
      return
    }
    game.undo()
    const pts = ['🎯 Presne ako ' + master.short + '!', '👍 Správne, na 2. pokus!', '✅ Napokon správne, na 3. pokus.'][tries]
    comment = `${pts} <b>${masterSan}</b>${stop.note ? ' — ' + stop.note : ''}`
    goTo(ply + 1, false)
    if (ply >= current.moves.length) finishGame()
    return
  }

  // zlý ťah — vrátiť a započítať pokus
  game.undo()
  soundWrong()
  tries++
  const hintFrom = (isMistake ? stop.accept[0] : expected).slice(0, 2)
  if (tries >= MAX_TRIES) {
    results[i] = 0
    comment = isMistake
      ? `💡 Lepší bol ťah <b>${stop.best}</b>. ${master.short} zahral <b>${masterSan}</b>, čo bola chyba.`
      : `💡 ${master.short} zahral <b>${masterSan}</b>${stop.note ? ' — ' + stop.note : ''}`
    if (isMistake) {
      // ukáž najlepší ťah, potom pokračuj ťahom z partie
      const best = stop.accept[0]
      setTimeout(() => highlightMove(best.slice(0, 2), best.slice(2, 4)), 250)
    }
    const at = ply
    setTimeout(() => {
      if (!state.mastersMode || ply !== at) return
      goTo(ply + 1)
      if (ply >= current.moves.length) finishGame()
    }, isMistake ? 2200 : 300)
  } else if (tries === MAX_TRIES - 1) {
    comment = isMistake
      ? `❌ Ani toto nie je výrazne lepšie. Nápoveda: lepší ťah začína na políčku <b>${hintFrom}</b>. Posledný pokus!`
      : `❌ Nie. Nápoveda: ${master.short} ťahal figúrou z políčka <b>${hintFrom}</b>. Posledný pokus!`
    setTimeout(() => {
      const sq = document.querySelector('.square-' + hintFrom)
      if (sq) sq.style.background = '#74c0f7'
    }, 250)
  } else {
    const left = MAX_TRIES - tries
    comment = isMistake
      ? `❌ Toto nie je lepšie ako ťah majstra. Skús to znova (${left} ${left === 1 ? 'pokus' : 'pokusy'}).`
      : `❌ Toto ${master.short} nezahral. Skús to znova (${left} ${left === 1 ? 'pokus' : 'pokusy'}).`
  }
  renderInfo()
  return 'snapback'
}

// ---------- koniec partie ----------

function finishGame() {
  stopAuto()
  if (gameDone) { renderInfo(); return }
  gameDone = true
  const stops = current.stops.length
  const points = Object.values(results).reduce((s, t) => s + (t ? STOP_POINTS[t - 1] : 0), 0)
  const pct = stops ? points / (stops * 3) : 1
  const stars = pct >= 0.9 ? 3 : pct >= 0.6 ? 2 : 1
  const prev = progress(current.id)
  let coins = 0
  if (!prev.completed) {
    coins = Object.values(results).reduce((s, t) => s + (t ? STOP_COINS[t - 1] : 0), 0)
    if (coins) addCoins(coins)
  }
  state.mastersProgress[current.id] = { completed: true, stars: Math.max(prev.stars, stars) }
  // do passu eventu idú len nové ⭐ (zlepšenie rekordu partie)
  const newStars = Math.max(0, stars - prev.stars)
  state.mastersGamesCompleted = Object.values(state.mastersProgress).filter(p => p.completed).length
  saveAll()
  checkMastery(master)
  soundSolved()
  if (stars === 3) launchConfetti(3000)
  const found = Object.values(results).filter(t => t > 0).length
  comment = `🏁 <b>Koniec partie (${current.result}).</b> Trafil si ${found} z ${stops} zastavení. ${starsHtml(stars)}` +
    (coins ? ` · +${coins} 🪙` : prev.completed ? ' · mince sa dávajú len za prvé dohranie' : '') +
    (prev.stars > stars ? ` · tvoj rekord ostáva ${'⭐'.repeat(prev.stars)}` : '')
  renderInfo()
  checkAchievements()
  trackEventTask('master_game')
  valEarn(2) // 💘 Valentín
  if (!master.id) weeklyGameFinished(current.id, !prev.completed, newStars)
  else if (newStars) addPassStars(newStars, 'Partia majstra')
}

// Partia týždňa sa spúšťa z okna eventu
export function startWeeklyGame(id) {
  if (WEEKLY_GAMES.some(g => g.id === id)) startGame(id)
}

export function exitMastersGame() {
  if (!state.mastersMode) return
  stopAuto()
  state.mastersMode = false
  current = null
  document.getElementById('mastersInfo').style.display = 'none'
  document.body.classList.remove('masters-active')
  document.getElementById('normalActions').style.display = 'flex'
  ;['dailyBtn', 'rushBtn', 'survivalBtn', 'trainingBtn', 'blunderBtn', 'aiBtn', 'bossBtn'].forEach(id => {
    const el = document.getElementById(id)
    if (el) el.style.display = 'inline-block'
  })
  document.getElementById('mastersBtn').style.display = isMastersReleased() ? '' : 'none'
  applyFilter()
  loadRandomPuzzle()
}

// ---------- panel pod šachovnicou ----------

function renderInfo() {
  const el = document.getElementById('mastersInfo')
  const total = current.moves.length
  const finished = gameDone && ply >= total
  // zoznam ťahov: 1. e4 e5 2. Nf3 … (zastavenia označené, aktuálny ťah zvýraznený)
  let list = ''
  for (let p = 0; p < total; p++) {
    if (p > ply && !finished) break
    const i = stopIndexAt(p)
    const mark = i >= 0 ? (i in results ? (results[i] ? ' ms-stop-ok' : ' ms-stop-miss') : ' ms-stop-open') +
      (current.stops[i].type === 'mistake' ? ' ms-stop-mistake' : '') : ''
    if (p % 2 === 0) list += `<span class="ms-num">${p / 2 + 1}.</span>`
    if (p === ply) { if (!finished) list += `<span class="ms-ply ms-next">…</span>`; break }
    list += `<button class="ms-ply${p === ply - 1 ? ' current' : ''}${mark}" data-mctl="ply" data-ply="${p + 1}">${current.san[p]}</button>`
  }
  const open = atOpenStop()
  el.innerHTML = `
    <div class="ms-game-head">
      <b>${current.title}</b>
      <span>${current.white} – ${current.black} · ${current.year}</span>
    </div>
    <div class="ms-comment ${open ? 'stop' : ''}">${comment}</div>
    ${open ? `<div class="ms-tries">Pokusy: ${'❤️'.repeat(MAX_TRIES - tries)}${'🖤'.repeat(tries)}</div>` : ''}
    <div class="ms-controls">
      <button data-mctl="start" title="Na začiatok">⏮</button>
      <button data-mctl="prev" title="Späť (←)">◀</button>
      <button data-mctl="auto" class="${autoTimer ? 'on' : ''}" ${open || ply >= total ? 'disabled' : ''} title="Prehrávať automaticky">${autoTimer ? '⏸' : '▶▶'}</button>
      <button data-mctl="next" ${open || ply >= total ? 'disabled' : ''} title="Ďalší ťah (→)">▶</button>
      <span class="ms-progress">${ply} / ${total}</span>
    </div>
    <div class="ms-moves">${list}</div>
    <div class="btn-row ms-actions">
      ${finished ? '<button data-mctl="replay">🔄 Hrať znova</button>' : ''}
      <button data-mctl="list">${master.id ? '📚 Výber partií' : '🏛 Späť do eventu'}</button>
      <button data-mctl="exit">🚪 Ukončiť</button>
    </div>
  `
  const cur = el.querySelector('.ms-ply.current, .ms-next')
  if (cur) cur.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}
