// ❓ KVÍZ „KTO TO ZAHRAL?“ — záložka v Exploring Masters. Ukáže pozíciu zo slávnej partie
// a hráč háda, ktorý majster ju hral (4 možnosti). 10 otázok, za správnu odpoveď 2 🪙.
// Otázky sa berú zo všetkých majstrov (aj zamknutých) — kvíz je aj spôsob, ako ich spoznať.

import { state, saveAll } from './state.js'
import { pieceImageUrl } from './game-instance.js'
import { addCoins } from './coins.js'
import { soundCorrect, soundWrong, soundSolved } from './audio.js'
import { MASTERS } from './masters-data.js'

const QUESTIONS = 10
const COINS_PER_CORRECT = 2

let round = null // { qs: [...], i, score, answered }
let qBoard = null

const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1])
const pick = a => a[Math.floor(Math.random() * a.length)]
// porovnanie mien bez diakritiky (Polgárová = Polgar, Aljechin, …)
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().slice(0, 5)

function fenAt(g, ply) {
  const c = new Chess()
  for (let p = 0; p < ply; p++) {
    const u = g.moves[p]
    c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || 'q' })
  }
  return c.fen()
}

function makeQuestion(used) {
  let m, g
  do { m = pick(MASTERS); g = pick(m.games) } while (used.has(g.id))
  used.add(g.id)
  // pozícia zo stredu partie (nie otvorenie, nie úplný koniec)
  const lo = Math.min(16, g.moves.length - 1)
  const hi = Math.max(lo, Math.min(44, g.moves.length - 2))
  const ply = lo + Math.floor(Math.random() * (hi - lo + 1))
  // súper môže byť tiež majster zo zoznamu — ten nesmie byť medzi zlými možnosťami
  const wrong = shuffle(MASTERS.filter(x => x !== m && norm(x.short) !== norm(g.white) && norm(x.short) !== norm(g.black))).slice(0, 3)
  return { m, g, fen: fenAt(g, ply), moveNo: Math.floor(ply / 2) + 1, options: shuffle([m, ...wrong]) }
}

function newRound() {
  const used = new Set()
  round = { qs: Array.from({ length: QUESTIONS }, () => makeQuestion(used)), i: 0, score: 0, answered: false }
}

// HTML záložky (masters.js ho vloží pod hlavičku okna) — šachovnica sa vytvorí až v afterRender
export function quizHtml() {
  if (!round) return `
    <p class="ms-intro">Ukážeme ti pozíciu zo slávnej partie a ty hádaš, <b>ktorý majster ju hral</b>.
      ${QUESTIONS} otázok, za každú správnu odpoveď ${COINS_PER_CORRECT} 🪙.</p>
    <div class="ms-total">🏅 Najlepší výsledok: ${state.quizBest} / ${QUESTIONS}</div>
    <div class="qz-center"><button class="qz-start" data-quiz="start">▶ Začať kvíz</button></div>`

  if (round.i >= QUESTIONS) {
    const coins = round.score * COINS_PER_CORRECT
    return `
      <div class="qz-end">
        <div class="qz-big">${round.score} / ${QUESTIONS}</div>
        <p>${round.score === QUESTIONS ? '🏆 Dokonalé! Poznáš majstrov ako vlastné vrecko.' : round.score >= 7 ? '🎉 Výborne!' : round.score >= 4 ? '👍 Dobrý výsledok.' : '📚 Nabudúce to bude lepšie — skús si prejsť ich partie.'}</p>
        ${coins ? `<p>+${coins} 🪙</p>` : ''}
        ${round.newBest ? '<p>🏅 <b>Nový rekord!</b></p>' : ''}
        <button class="qz-start" data-quiz="start">🔄 Hrať znova</button>
      </div>`
  }

  const q = round.qs[round.i]
  const side = q.g.master === 'w' ? 'bielymi' : 'čiernymi'
  return `
    <div class="qz-bar"><span>Otázka ${round.i + 1} / ${QUESTIONS}</span><span>✅ ${round.score}</span></div>
    <p class="qz-q">Kto hral túto partiu ${side}? <span>(${q.g.year}, po ${q.moveNo}. ťahu)</span></p>
    <div class="qz-board-wrap"><div id="quizBoard"></div></div>
    <div class="qz-options">${q.options.map(o => {
      let cls = ''
      if (round.answered) cls = o === q.m ? 'right' : o === round.answered ? 'wrong' : 'dim'
      return `<button class="qz-opt ${cls}" data-quiz="answer" data-id="${o.id}" ${round.answered ? 'disabled' : ''}>${o.icon} ${o.name}</button>`
    }).join('')}</div>
    ${round.answered ? `
      <p class="qz-reveal">${round.answered === q.m ? '✅ Správne!' : '❌ Nie — bol to ' + q.m.name + '.'}<br>
        <small>${q.g.white} – ${q.g.black} · ${q.g.title.split(' · ').slice(1).join(' · ')}</small></p>
      <div class="qz-center"><button class="qz-start" data-quiz="next">${round.i + 1 < QUESTIONS ? '➡ Ďalšia otázka' : '🏁 Výsledok'}</button></div>` : ''}`
}

export function quizAfterRender() {
  const el = document.getElementById('quizBoard')
  if (!el || !round || round.i >= QUESTIONS) return
  const q = round.qs[round.i]
  el.style.width = Math.min(320, document.getElementById('mastersModal').clientWidth - 48) + 'px'
  qBoard = Chessboard('quizBoard', {
    position: q.fen,
    draggable: false,
    pieceTheme: p => pieceImageUrl(p),
    orientation: q.g.master === 'w' ? 'white' : 'black',
  })
}

// vráti true, ak treba prekresliť záložku
export function handleQuizClick(el) {
  const a = el.dataset.quiz
  if (a === 'start') { newRound(); return true }
  if (!round) return false
  const q = round.qs[round.i]
  if (a === 'answer' && !round.answered) {
    const chosen = MASTERS.find(m => m.id === el.dataset.id)
    round.answered = chosen
    if (chosen === q.m) { round.score++; soundCorrect() } else soundWrong()
    return true
  }
  if (a === 'next' && round.answered) {
    round.i++
    round.answered = false
    if (round.i >= QUESTIONS) finish()
    return true
  }
  return false
}

function finish() {
  const coins = round.score * COINS_PER_CORRECT
  if (coins) addCoins(coins)
  round.newBest = round.score > state.quizBest
  if (round.newBest) state.quizBest = round.score
  saveAll()
  soundSolved()
}
