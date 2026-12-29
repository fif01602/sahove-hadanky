// 🖍️ ŠÍPKY A ZVÝRAZNENIE na hlavnej šachovnici (ako pri analýze partie):
//  • pravé tlačidlo ťahaj z políčka na políčko = šípka (znova to isté = zmizne)
//  • pravý klik na políčko = zvýraznené políčko
//  • so Shiftom červená, s Ctrl/Alt modrá, inak zelená
//  • ľavý klik alebo nová pozícia všetko zmaže
// Kreslí sa do SVG nad šachovnicou; s ťahaním figúrok (chessboard.js) sa nebije.

import { board } from './game-instance.js'

const COLORS = { g: 'rgba(21, 128, 61, 0.8)', r: 'rgba(220, 38, 38, 0.8)', b: 'rgba(37, 99, 235, 0.8)' }

let marks = [] // { from, to, c } — to === from = zvýraznené políčko
let start = null
let fenAt = ''
let orientAt = ''

const boardEl = () => document.getElementById('board')
const squareAt = e => {
  const sq = e.target.closest && e.target.closest('[data-square]')
  return sq ? sq.dataset.square : null
}
const colorOf = e => e.shiftKey ? 'r' : (e.ctrlKey || e.altKey || e.metaKey) ? 'b' : 'g'

function center(sq, box) {
  const el = boardEl().querySelector('.square-' + sq)
  if (!el) return null
  const r = el.getBoundingClientRect()
  return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2, w: r.width }
}

function draw() {
  const host = boardEl()
  if (!host) return
  let svg = host.querySelector('.ba-svg')
  if (!marks.length) { if (svg) svg.remove(); return }
  if (!svg) {
    svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('class', 'ba-svg')
    host.appendChild(svg)
  }
  const box = host.getBoundingClientRect()
  svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`)
  let out = '<defs>' + Object.entries(COLORS).map(([k, c]) =>
    `<marker id="ba-h-${k}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${c}"/></marker>`).join('') + '</defs>'
  for (const m of marks) {
    const a = center(m.from, box), b = center(m.to, box)
    if (!a || !b) continue
    if (m.from === m.to) {
      out += `<circle cx="${a.x}" cy="${a.y}" r="${a.w * 0.44}" fill="none" stroke="${COLORS[m.c]}" stroke-width="${a.w * 0.08}"/>`
      continue
    }
    // koniec šípky trochu pred stredom cieľa, nech hrot nezakryje figúrku úplne
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), cut = a.w * 0.3
    const ex = b.x - dx / len * cut, ey = b.y - dy / len * cut
    out += `<line x1="${a.x}" y1="${a.y}" x2="${ex}" y2="${ey}" stroke="${COLORS[m.c]}" stroke-width="${a.w * 0.17}" stroke-linecap="round" marker-end="url(#ba-h-${m.c})"/>`
  }
  svg.innerHTML = out
}

export function clearArrows() {
  if (!marks.length) return
  marks = []
  draw()
}

function toggle(from, to, c) {
  const i = marks.findIndex(m => m.from === from && m.to === to)
  if (i >= 0 && marks[i].c === c) marks.splice(i, 1)
  else if (i >= 0) marks[i].c = c
  else marks.push({ from, to, c })
  fenAt = board ? board.fen() : ''
  orientAt = board ? board.orientation() : ''
  draw()
}

export function initArrows() {
  const host = boardEl()
  if (!host) return
  // capture: pravé tlačidlo nesmie dôjsť k chessboard.js (ten by začal ťahať figúrku)
  host.addEventListener('mousedown', e => {
    if (e.button === 2) { e.stopPropagation(); e.preventDefault(); start = squareAt(e) }
    else if (e.button === 0) clearArrows()
  }, true)
  host.addEventListener('mouseup', e => {
    if (e.button !== 2 || !start) return
    const end = squareAt(e)
    if (end) toggle(start, end, colorOf(e))
    start = null
  }, true)
  host.addEventListener('contextmenu', e => e.preventDefault())
  window.addEventListener('resize', draw)
  // nová pozícia (ťah, ďalšia úloha, otočenie) → šípky preč
  setInterval(() => {
    if (!marks.length || !board) return
    if (board.fen() !== fenAt) clearArrows()
    else if (board.orientation() !== orientAt) { orientAt = board.orientation(); draw() }
  }, 400)
}
