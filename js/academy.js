// 🎓 ŠACHOVÁ AKADÉMIA — učebná cesta: kapitoly → lekcie → 5 úloh na jednu tému.
// Lekcia = krátka teória s ukážkou + 5 úloh s rastúcim ratingom. Hviezdy podľa chýb:
// 0 chýb ⭐⭐⭐, 1 chyba ⭐⭐, viac ⭐; po nápovede najviac ⭐.
// Dokončená lekcia odomkne ďalšiu. Po všetkých lekciách kapitoly príde skúška
// (10 úloh, najviac 2 chyby, bez nápovedy) — tá odomkne ďalšiu kapitolu.
// Odmeny: lekcia prvýkrát 10 🪙, prvé ⭐⭐⭐ +5 🪙, skúška 5 💎 + titul (achievement),
// všetky skúšky → exkluzívna ikona 🎓. Nové ⭐ idú počas eventu aj do event passu.
// 🔁 Opakovačka: úloha s chybou alebo nápovedou sa vráti o 1 deň; každé čisté vyriešenie
// ju posunie ďalej (3, potom 7 dní), po treťom čistom vyriešení zmizne. Chyba = znova od 1 dňa.
// Každá vyriešená úloha v akadémii sa počíta do štatistík dňa a (bez nápovedy) do 🔥 série.
// Vlastná šachovnica v okne (ako endgame.js) — s hlavnou hrou sa nebije.
// Dáta: js/academy-data.js (generuje build_academy.py).
//
// Vydanie: ACADEMY_RELEASE. Lokálny náhľad pred vydaním: ?akademia=1 (vypnutie ?akademia=0).

import { state, saveAll } from './state.js'
import { pieceImageUrl } from './game-instance.js'
import { soundCorrect, soundWrong, soundSolved } from './audio.js'
import { launchConfetti } from './confetti.js'
import { addCoins, addDiamonds } from './coins.js'
import { checkAchievements } from './achievements.js'
import { showAchievementPopup } from './popup.js'
import { recordStreakSolve } from './day-streak.js'
import { getTodayString } from './utils.js'
import { ACADEMY } from './academy-data.js'
import { valEarn } from './valentin.js'

const ACADEMY_RELEASE = new Date('2027-01-30T20:00:00')
const REPLY_DELAY = 450
const NEXT_DELAY = 900
const LESSON_COINS = 10
const THREE_STAR_COINS = 5
const EXAM_DIAMONDS = 5
const EXAM_MAX_MISTAKES = 2
export const GRADUATE_ICON = 'icon_academy_grad'
const REVIEW_INTERVALS = [1, 3, 7] // dni do ďalšieho opakovania po 0., 1., 2. čistom vyriešení
const REVIEW_SESSION = 10
const REVIEW_COINS = 2

// ⭐ do event passu „Majstri šachu“ — modul eventu sa načíta, len ak existuje
// (na vetvách bez eventu sa volanie potichu preskočí; mimo eventu nič nepripíše)
function addEventPassStars(n) {
  if (n <= 0) return
  valEarn(n) // 💘 Valentín: 1 💝 za každú novú ⭐
  import('./masters-event.js')
    .then(m => m.addPassStars && m.addPassStars(n, 'Šachová akadémia'))
    .catch(() => {})
}

const $ = id => document.getElementById(id)
const starsOf = id => state.academyStars[id] || 0
const starStr = n => '⭐'.repeat(n) + '☆'.repeat(3 - n)
const allLessons = () => ACADEMY.flatMap(c => c.lessons)
const maxStars = () => allLessons().length * 3
const totalStars = () => allLessons().reduce((s, l) => s + starsOf(l.id), 0)
const lessonsDone = ch => ch.lessons.every(l => starsOf(l.id) > 0)
const examPassed = ch => !!state.academyExams[ch.id]
const chapterDone = ch => lessonsDone(ch) && examPassed(ch)

function isLocal() {
  return location.hostname === 'localhost' || location.hostname === '127.0.0.1'
}

export function academyReleased() {
  return Date.now() >= ACADEMY_RELEASE.getTime() || (isLocal() && localStorage.getItem('academyPreview') === '1')
}

function chapterUnlocked(ci) {
  return ci === 0 || chapterDone(ACADEMY[ci - 1])
}

function lessonUnlocked(ci, li) {
  if (!chapterUnlocked(ci)) return false
  return li === 0 || starsOf(ACADEMY[ci].lessons[li - 1].id) > 0
}

// ---------- 🔁 opakovačka ----------

function dateIn(days) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}

const reviewKey = p => p.fen
export const reviewDueCount = () => Object.values(state.academyReview).filter(r => r.due <= getTodayString()).length

function reviewFail(p) {
  state.academyReview[reviewKey(p)] = { p: { fen: p.fen, moves: p.moves, rating: p.rating }, step: 0, due: dateIn(REVIEW_INTERVALS[0]) }
  saveAll()
}

// čisté vyriešenie úlohy z opakovačky → posun na ďalší interval, po poslednom zmizne
function reviewPass(p) {
  const r = state.academyReview[reviewKey(p)]
  if (!r) return
  r.step++
  if (r.step >= REVIEW_INTERVALS.length) delete state.academyReview[reviewKey(p)]
  else r.due = dateIn(REVIEW_INTERVALS[r.step])
  saveAll()
}

function reviewHtml() {
  const due = reviewDueCount()
  const total = Object.keys(state.academyReview).length
  if (total === 0) return ''
  return `
    <div class="ac-review">
      <span>🔁 <b>Opakovačka</b><small>${due ? `${due} ${due === 1 ? 'úloha' : due < 5 ? 'úlohy' : 'úloh'} na dnes` : `nič na dnes · čaká ${total}`}</small></span>
      <button class="${due ? 'mx-primary' : ''}" data-ac="review" ${due ? '' : 'disabled'}>${due ? '▶ Opakovať' : '✅ Hotovo'}</button>
    </div>`
}

function startReview() {
  const today = getTodayString()
  const due = Object.values(state.academyReview)
    .filter(r => r.due <= today)
    .sort((a, b) => a.due.localeCompare(b.due) || a.p.rating - b.p.rating)
    .slice(0, REVIEW_SESSION)
    .map(r => r.p)
    .sort((a, b) => a.rating - b.rating)
  if (!due.length) return renderMap()
  lessonRef = null
  startRun(due, '🔁 Opakovačka', false, true)
}

function finishReview() {
  const total = run.puzzles.length
  const clean = run.results.filter(Boolean).length
  const coins = clean * REVIEW_COINS
  stopRun()
  if (coins) addCoins(coins)
  saveAll()
  updateAcademyButton()
  if (clean === total) launchConfetti(2000)
  const left = reviewDueCount()
  $('academyModal').innerHTML = head('🔁 Opakovačka', true) + `
    <div class="ac-result">
      <div class="ac-result-stars">🔁</div>
      <p><b>Bez chyby: ${clean} / ${total}</b></p>
      ${coins ? `<p class="ac-reward">+${coins} 🪙</p>` : ''}
      <p><small>Úlohy bez chyby sa vrátia neskôr (o 3, potom o 7 dní) a po treťom zvládnutí zmiznú. Úlohy s chybou uvidíš zajtra.</small></p>
    </div>
    <div class="btn-row mx-buttons">
      ${left ? `<button class="mx-primary" data-ac="review">▶ Ďalších ${Math.min(left, REVIEW_SESSION)}</button>` : ''}
      <button data-ac="map">🗺 Mapa</button>
    </div>`
}

// ---------- okno a mapa ----------

export function openAcademy() {
  if (!academyReleased()) return
  $('academyModal').classList.add('open')
  $('academyBackdrop').classList.add('open')
  renderMap()
}

export function closeAcademy() {
  stopRun()
  $('academyModal').classList.remove('open')
  $('academyBackdrop').classList.remove('open')
  updateAcademyButton()
}

function head(title, back) {
  return `
    <div class="mx-head">
      ${back ? `<button class="mx-close" data-ac="map">← Mapa</button>` : ''}
      <h3>${title}</h3>
      <button class="mx-close" data-ac="close">✕</button>
    </div>`
}

function renderMap() {
  stopRun()
  const m = $('academyModal')
  m.innerHTML = head('🎓 Šachová akadémia') + `
    <p class="mx-intro">Krok za krokom od prvého matu po kombinácie. Každá lekcia má krátku teóriu a 5 úloh — za lekciu bez chyby sú ⭐⭐⭐.</p>
    <div class="mx-total">⭐ ${totalStars()} / ${maxStars()}</div>
    ${reviewHtml()}
    <div class="ac-path">${ACADEMY.map((ch, ci) => chapterHtml(ch, ci)).join('')}</div>`
  // posuň mapu na prvú nedokončenú kapitolu
  const cur = m.querySelector('.ac-chapter.current')
  if (cur) m.scrollTop = Math.max(0, cur.offsetTop - 80)
}

function chapterHtml(ch, ci) {
  const unlocked = chapterUnlocked(ci)
  const done = chapterDone(ch)
  const stars = ch.lessons.reduce((s, l) => s + starsOf(l.id), 0)
  const current = unlocked && !done
  const nodes = ch.lessons.map((l, li) => {
    const open = lessonUnlocked(ci, li)
    const s = starsOf(l.id)
    const cls = s > 0 ? 'done' : open ? 'next' : 'locked'
    return `
      <button class="ac-node ${cls}" data-ac="lesson" data-ci="${ci}" data-li="${li}" ${open ? '' : 'disabled'} title="${l.name}">
        <span class="ac-node-icon">${open ? l.icon : '🔒'}</span>
        <span class="ac-node-name">${l.name}</span>
        <span class="ac-node-stars">${s > 0 ? starStr(s) : open ? 'Nová' : ''}</span>
      </button>`
  }).join('') + examNodeHtml(ch, ci)
  return `
    <div class="ac-chapter ${unlocked ? '' : 'locked'} ${current ? 'current' : ''} ${done ? 'done' : ''}">
      <div class="ac-chapter-head">
        <span class="ac-chapter-icon">${unlocked ? ch.icon : '🔒'}</span>
        <span class="ac-chapter-title">${ci + 1}. ${ch.name}<small>${unlocked ? ch.desc : 'Dokonči predchádzajúcu kapitolu.'}</small></span>
        <span class="ac-chapter-stars">⭐ ${stars}/${ch.lessons.length * 3}</span>
      </div>
      ${unlocked ? `<div class="ac-nodes">${nodes}</div>` : ''}
      ${unlocked && ch.id === 'c9' ? `<button class="ac-link" data-ac="endgames">🏁 Precvič koncovky proti počítaču</button>` : ''}
    </div>`
}

function examNodeHtml(ch, ci) {
  const open = chapterUnlocked(ci) && lessonsDone(ch)
  const passed = examPassed(ch)
  const cls = passed ? 'done' : open ? 'next' : 'locked'
  return `
    <button class="ac-node ac-exam ${cls}" data-ac="exam" data-ci="${ci}" ${open ? '' : 'disabled'} title="Skúška">
      <span class="ac-node-icon">${passed ? '🏅' : open ? '📝' : '🔒'}</span>
      <span class="ac-node-name">Skúška</span>
      <span class="ac-node-stars">${passed ? '✅ Splnená' : open ? '10 úloh' : ''}</span>
    </button>`
}

// ---------- skúška ----------

function renderExamIntro(ci) {
  stopRun()
  const ch = ACADEMY[ci]
  lessonRef = { ci, li: null, lesson: null, exam: true }
  const passed = examPassed(ch)
  $('academyModal').innerHTML = head(`📝 Skúška · ${ch.icon} ${ch.name}`, true) + `
    <p class="ac-theory">🎓 <b>10 úloh</b> zo všetkých lekcií kapitoly, od ľahších po ťažšie.<br>
      Prejdeš, ak budeš mať chybu najviac v <b>${EXAM_MAX_MISTAKES}</b> úlohách. Nápoveda tu nie je.</p>
    <p>Odmena: <b>+${EXAM_DIAMONDS} 💎</b> a titul kapitoly${ci + 1 < ACADEMY.length ? ` · odomkne sa <b>${ACADEMY[ci + 1].icon} ${ACADEMY[ci + 1].name}</b>` : ''}.</p>
    ${passed ? '<p class="mx-best">✅ Skúšku už máš splnenú — môžeš si ju zopakovať.</p>' : ''}
    <div class="btn-row mx-buttons">
      <button class="mx-primary" data-ac="startExam">🚀 Začať skúšku</button>
    </div>`
}

function finishExam(failed) {
  const { ci } = lessonRef
  const ch = ACADEMY[ci]
  const firstPass = !failed && !examPassed(ch)
  const mistakes = run.mistakes
  stopRun()
  lessonRef = { ci, li: null, lesson: null, exam: true }
  let rewards = ''
  if (firstPass) {
    state.academyExams[ch.id] = true
    addDiamonds(EXAM_DIAMONDS)
    saveAll()
    rewards = `<p class="ac-reward">+${EXAM_DIAMONDS} 💎</p>`
    launchConfetti(3500)
    soundSolved()
    checkAchievements()
    checkGraduate()
  }
  const next = ci + 1 < ACADEMY.length ? ACADEMY[ci + 1] : null
  $('academyModal').innerHTML = head(`📝 Skúška · ${ch.icon} ${ch.name}`, true) + `
    <div class="ac-result">
      <div class="ac-result-stars">${failed ? '❌' : '🏅'}</div>
      ${failed
        ? `<p><b>Skúška nevyšla</b> — chyba v ${mistakes} úlohách (povolené najviac ${EXAM_MAX_MISTAKES}).</p><p>Zopakuj si lekcie a skús to znova!</p>`
        : `<p><b>Skúška splnená!</b> ${mistakes === 0 ? 'Bez jedinej chyby!' : `Chyba v ${mistakes} ${mistakes === 1 ? 'úlohe' : 'úlohách'}.`}</p>`}
      ${rewards}
      ${firstPass && next ? `<p class="ac-unlock">🔓 Odomkla sa kapitola <b>${next.icon} ${next.name}</b>!</p>` : ''}
    </div>
    <div class="btn-row mx-buttons">
      ${failed ? `<button class="mx-primary" data-ac="startExam">🔄 Skúsiť znova</button>` : ''}
      <button data-ac="map">🗺 Mapa</button>
    </div>`
}

// všetky skúšky → exkluzívna ikona (len raz)
function checkGraduate() {
  if (!ACADEMY.every(examPassed) || state.ownedItems.includes(GRADUATE_ICON)) return
  state.ownedItems.push(GRADUATE_ICON)
  saveAll()
  showAchievementPopup({
    label: '🎓 Absolvent Šachovej akadémie',
    desc: 'Zvládol si všetky skúšky! Exkluzívna ikona 🎓 je v tvojom profile.',
  })
}

// ---------- úvod lekcie (teória + ukážka) ----------

let lessonRef = null   // { ci, li, lesson }
let demo = null        // { game, board, timer }

function renderIntro(ci, li) {
  stopRun()
  const lesson = ACADEMY[ci].lessons[li]
  lessonRef = { ci, li, lesson }
  const m = $('academyModal')
  const s = starsOf(lesson.id)
  m.innerHTML = head(`${lesson.icon} ${lesson.name}`, true) + `
    <p class="ac-chapter-tag">${ACADEMY[ci].icon} Kapitola ${ci + 1} · Lekcia ${li + 1} / ${ACADEMY[ci].lessons.length}</p>
    <p class="ac-theory">📖 ${lesson.theory}</p>
    <p class="ac-demo-label">Ukážka — ${sideToMove(lesson.example.fen)} na ťahu:</p>
    <div class="mx-board-wrap"><div id="acDemo"></div></div>
    <p id="acDemoStatus" class="mx-result"></p>
    <div class="btn-row mx-buttons">
      <button data-ac="demo">▶ Ukáž riešenie</button>
      <button class="mx-primary" data-ac="start">${s > 0 ? '🔄 Zopakovať lekciu' : '🚀 Začať lekciu'} (5 úloh)</button>
    </div>
    ${s > 0 ? `<p class="mx-best">Tvoj najlepší výsledok: ${starStr(s)}</p>` : ''}`
  const g = new Chess(lesson.example.fen)
  const width = Math.min(300, m.clientWidth - 40)
  $('acDemo').style.width = width + 'px'
  const b = Chessboard('acDemo', {
    position: lesson.example.fen,
    orientation: g.turn() === 'w' ? 'white' : 'black',
    draggable: false,
    pieceTheme: p => pieceImageUrl(p),
  })
  demo = { game: g, board: b, timer: null, fen: lesson.example.fen, moves: lesson.example.moves }
}

function sideToMove(fen) {
  return fen.split(' ')[1] === 'w' ? 'biely' : 'čierny'
}

function playDemo() {
  if (!demo) return
  clearTimeout(demo.timer)
  demo.game.load(demo.fen)
  demo.board.position(demo.fen, false)
  clearMarks('#acDemo')
  let i = 0
  const step = () => {
    if (!demo || i >= demo.moves.length) {
      if (demo) $('acDemoStatus').innerHTML = demo.game.in_checkmate() ? '💀 <b>Mat!</b>' : '✅ Hotovo — teraz ty!'
      return
    }
    const mv = applyUci(demo.game, demo.moves[i])
    demo.board.position(demo.game.fen(), true)
    if (mv) mark('#acDemo', mv.from, mv.to, i % 2 === 0 ? 'ac-good' : 'ac-reply')
    $('acDemoStatus').textContent = `${i % 2 === 0 ? '👉' : '↩'} ${mv ? mv.san : ''}`
    i++
    demo.timer = setTimeout(step, 1000)
  }
  demo.timer = setTimeout(step, 300)
}

// ---------- riešenie úloh ----------

let run = null // { puzzles, idx, moveIdx, game, board, mistakes, hint, puzzleMistake, results[], busy, timer }

function stopRun() {
  if (run) clearTimeout(run.timer)
  if (demo) clearTimeout(demo.timer)
  run = null
  demo = null
  clearSelection()
}

function startLesson() {
  const { lesson } = lessonRef
  startRun(lesson.puzzles, `${lesson.icon} ${lesson.name}`, false)
}

function startExam() {
  const ch = ACADEMY[lessonRef.ci]
  startRun(ch.exam, `📝 Skúška · ${ch.icon} ${ch.name}`, true)
}

function startRun(puzzles, title, exam, review = false) {
  if (demo) clearTimeout(demo.timer)
  demo = null
  run = { puzzles, exam, review, idx: 0, mistakes: 0, hint: false, results: [], timer: null }
  const m = $('academyModal')
  m.innerHTML = head(title, true) + `
    <div class="ac-progress" id="acProgress"></div>
    <div class="mx-board-wrap"><div id="acBoard"></div></div>
    <p id="acStatus" class="mx-result"></p>
    <div class="btn-row mx-buttons">
      ${exam ? '' : `<button data-ac="hint">💡 Nápoveda</button>`}
    </div>`
  $('acBoard').style.width = Math.min(380, m.clientWidth - 40) + 'px'
  run.board = Chessboard('acBoard', {
    position: 'start',
    draggable: true,
    pieceTheme: p => pieceImageUrl(p),
    onDragStart: (src, piece) => canMove() && piece[0] === run.game.turn(),
    onDrop: handleDrop,
    onSnapEnd: () => run && run.board.position(run.game.fen(), false),
  })
  loadPuzzle()
}

function loadPuzzle() {
  const p = run.puzzles[run.idx]
  run.game = new Chess(p.fen)
  run.moveIdx = 0
  run.puzzleMistake = false
  run.puzzleHint = false
  run.busy = false
  run.color = run.game.turn()
  run.board.orientation(run.color === 'w' ? 'white' : 'black')
  run.board.position(p.fen, false)
  clearMarks('#acBoard')
  clearSelection()
  renderProgress()
  const left = run.exam ? ` · chyby ${run.mistakes}/${EXAM_MAX_MISTAKES}` : ''
  setStatus(`Úloha ${run.idx + 1} / ${run.puzzles.length} · ${run.color === 'w' ? '⚪ Biely' : '⚫ Čierny'} na ťahu · rating ${p.rating}${left}`)
}

function renderProgress() {
  $('acProgress').innerHTML = run.puzzles.map((_, i) => {
    const r = run.results[i]
    const cls = r === undefined ? (i === run.idx ? 'cur' : '') : r ? 'ok' : 'miss'
    return `<span class="ac-dot ${cls}"></span>`
  }).join('')
}

const canMove = () => run && !run.busy && run.game && run.game.turn() === run.color

function tryMove(from, to) {
  const p = run.puzzles[run.idx]
  const expected = p.moves[run.moveIdx]
  const piece = run.game.get(from)
  const promoRank = run.color === 'w' ? '8' : '1'
  let promotion
  if (piece && piece.type === 'p' && to[1] === promoRank) {
    promotion = expected.slice(0, 4) === from + to && expected.length === 5 ? expected[4] : 'q'
  }
  const mv = run.game.move({ from, to, promotion })
  if (!mv) return 'snapback'
  const uci = from + to + (mv.promotion || '')
  // správny ťah = ťah z riešenia, alebo hocijaký iný mat
  if (uci === expected || run.game.in_checkmate()) {
    mark('#acBoard', mv.from, mv.to, 'ac-good')
    run.moveIdx++
    if (run.game.in_checkmate() || run.moveIdx >= p.moves.length) {
      puzzleSolved()
    } else {
      soundCorrect()
      run.busy = true
      run.timer = setTimeout(opponentReply, REPLY_DELAY)
      setStatus('✅ Správne! Pokračuj…')
    }
    return
  }
  // zlý ťah — vráť ho späť
  run.game.undo()
  soundWrong()
  if (!run.puzzleMistake) {
    run.mistakes++
    reviewFail(p)
  }
  run.puzzleMistake = true
  mark('#acBoard', from, to, 'ac-bad')
  if (run.exam && run.mistakes > EXAM_MAX_MISTAKES) {
    run.busy = true
    run.results[run.idx] = false
    renderProgress()
    setStatus('❌ Tretia úloha s chybou — skúška sa končí.')
    run.timer = setTimeout(() => run && finishExam(true), 1400)
    return 'snapback'
  }
  setStatus(run.exam ? `❌ To nie je ono. Úlohy s chybou: ${run.mistakes}/${EXAM_MAX_MISTAKES}` : '❌ To nie je ono. Skús iný ťah.')
  return 'snapback'
}

function opponentReply() {
  if (!run) return
  const p = run.puzzles[run.idx]
  const mv = applyUci(run.game, p.moves[run.moveIdx])
  run.moveIdx++
  run.board.position(run.game.fen(), true)
  clearMarks('#acBoard')
  if (mv) mark('#acBoard', mv.from, mv.to, 'ac-reply')
  run.busy = false
  setStatus('Tvoj ťah — dokonči kombináciu.')
}

function puzzleSolved() {
  soundSolved()
  run.busy = true
  const p = run.puzzles[run.idx]
  const clean = !run.puzzleMistake && !run.puzzleHint
  run.results[run.idx] = clean
  if (run.review && clean) reviewPass(p)
  recordStreakSolve(!run.puzzleHint)
  renderProgress()
  setStatus(run.game.in_checkmate() ? '💀 <b>Mat!</b> Výborne.' : '🎉 <b>Vyriešené!</b>')
  run.timer = setTimeout(() => {
    if (!run) return
    run.idx++
    if (run.idx >= run.puzzles.length) run.review ? finishReview() : run.exam ? finishExam(false) : finishLesson()
    else loadPuzzle()
  }, NEXT_DELAY)
}

function showHint() {
  if (!run || run.exam || run.busy || !run.game) return
  const expected = run.puzzles[run.idx].moves[run.moveIdx]
  run.hint = true
  if (!run.puzzleHint && !run.puzzleMistake) reviewFail(run.puzzles[run.idx])
  run.puzzleHint = true
  clearMarks('#acBoard')
  mark('#acBoard', expected.slice(0, 2), null, 'ac-hint')
  setStatus(run.review ? '💡 Ťahaj figúrou na označenom políčku. (Úloha sa vráti zajtra.)' : '💡 Ťahaj figúrou na označenom políčku. (S nápovedou získaš najviac ⭐.)')
}

function finishLesson() {
  const { ci, li, lesson } = lessonRef
  let stars = run.mistakes === 0 ? 3 : run.mistakes === 1 ? 2 : 1
  if (run.hint) stars = 1
  const before = starsOf(lesson.id)
  const firstTime = before === 0
  let coins = 0
  if (stars > before) {
    state.academyStars[lesson.id] = stars
    if (firstTime) coins += LESSON_COINS
    if (stars === 3) coins += THREE_STAR_COINS
    if (coins) addCoins(coins)
    saveAll()
    addEventPassStars(stars - before)
    checkAchievements()
  }
  const ch = ACADEMY[ci]
  const nextLi = li + 1 < ch.lessons.length ? li + 1 : null
  const examJustOpened = firstTime && lessonsDone(ch) && !examPassed(ch)
  if (stars === 3) launchConfetti(2500)
  const mistakesTxt = run.hint ? 'použil si nápovedu' :
    run.mistakes === 0 ? 'bez jedinej chyby!' : `${run.mistakes} ${run.mistakes === 1 ? 'úloha' : run.mistakes < 5 ? 'úlohy' : 'úloh'} s chybou`
  stopRun()
  lessonRef = { ci, li, lesson }
  $('academyModal').innerHTML = head(`${lesson.icon} ${lesson.name}`, true) + `
    <div class="ac-result">
      <div class="ac-result-stars">${starStr(stars)}</div>
      <p><b>Lekcia dokončená</b> — ${mistakesTxt}</p>
      ${stars > before && !firstTime ? '<p>🆙 Nový najlepší výsledok!</p>' : ''}
      ${coins ? `<p class="ac-reward">+${coins} 🪙${stars > before ? ` · +${stars - before} ⭐` : ''}</p>` : ''}
      ${examJustOpened ? `<p class="ac-unlock">📝 Odomkla sa <b>skúška</b> kapitoly ${ch.icon} ${ch.name}!</p>` : ''}
    </div>
    <div class="btn-row mx-buttons">
      ${stars < 3 ? '<button data-ac="start">🔄 Skúsiť znova</button>' : ''}
      ${nextLi !== null ? `<button class="mx-primary" data-ac="lesson" data-ci="${ci}" data-li="${nextLi}">➡ Ďalšia lekcia</button>` : ''}
      ${nextLi === null && !examPassed(ch) ? `<button class="mx-primary" data-ac="exam" data-ci="${ci}">📝 Na skúšku</button>` : ''}
      <button data-ac="map">🗺 Mapa</button>
    </div>`
}

// ---------- pomocné: ťahy a značky ----------

function applyUci(g, uci) {
  return g.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
}

function clearMarks(sel) {
  document.querySelectorAll(`${sel} .ac-good, ${sel} .ac-bad, ${sel} .ac-reply, ${sel} .ac-hint`)
    .forEach(el => el.classList.remove('ac-good', 'ac-bad', 'ac-reply', 'ac-hint'))
}

function mark(sel, from, to, cls) {
  clearMarks(sel)
  ;[from, to].filter(Boolean).forEach(sq => {
    const el = document.querySelector(`${sel} .square-${sq}`)
    if (el) el.classList.add(cls)
  })
}

function setStatus(html) {
  const el = $('acStatus')
  if (el) el.innerHTML = html
}

// ---------- ťahy klikaním aj ťahaním (ako v endgame.js) ----------

let selected = null
const sqEl = sq => document.querySelector('#acBoard .square-' + sq)

function clearSelection() {
  selected = null
  document.querySelectorAll('#acBoard .move-dot, #acBoard .move-dot-capture').forEach(el => el.remove())
  document.querySelectorAll('#acBoard .square-selected').forEach(el => el.classList.remove('square-selected'))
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
    if (!was && canMove()) select(from)
    return 'snapback'
  }
  clearSelection()
  if (to === 'offboard' || !canMove()) return 'snapback'
  return tryMove(from, to)
}

function handleClick(e) {
  const el = e.target.closest('#acBoard [data-square]')
  if (!el || !canMove()) return
  const sq = el.dataset.square
  const piece = run.game.get(sq)
  if (piece && piece.color === run.color) {
    if (selected === sq) clearSelection()
    else select(sq)
    return
  }
  if (!selected) return
  const from = selected
  clearSelection()
  if (tryMove(from, sq) !== 'snapback') run && run.board.position(run.game.fen(), true)
}

// ---------- inicializácia ----------

export function updateAcademyButton() {
  const btn = $('academyBtn')
  if (!btn) return
  btn.style.display = academyReleased() ? '' : 'none'
  const due = reviewDueCount()
  btn.textContent = '🎓 Šachová akadémia' + (due ? ' · 🔁 ' + due : '')
}

export function initAcademy(openEndgames) {
  if (isLocal()) {
    const p = new URLSearchParams(location.search).get('akademia')
    if (p === '1') localStorage.setItem('academyPreview', '1')
    if (p === '0') localStorage.removeItem('academyPreview')
  }
  updateAcademyButton()
  // tlačidlo sa ukáže samo v čase vydania, aj keď je stránka otvorená
  if (!academyReleased()) {
    const t = setInterval(() => { if (academyReleased()) { updateAcademyButton(); clearInterval(t) } }, 30000)
  }
  $('academyModal').addEventListener('click', e => {
    if (e.target.closest('#acBoard')) return handleClick(e)
    const b = e.target.closest('[data-ac]')
    if (!b || b.disabled) return
    const a = b.dataset.ac
    if (a === 'close') closeAcademy()
    else if (a === 'map') renderMap()
    else if (a === 'lesson') renderIntro(+b.dataset.ci, +b.dataset.li)
    else if (a === 'demo') playDemo()
    else if (a === 'start') startLesson()
    else if (a === 'exam') renderExamIntro(+b.dataset.ci)
    else if (a === 'startExam') startExam()
    else if (a === 'review') startReview()
    else if (a === 'hint') showHint()
    else if (a === 'endgames') { closeAcademy(); openEndgames() }
  })
}
