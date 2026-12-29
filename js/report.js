// 🚩 NAHLÁSIŤ CHYBU V ÚLOHE — hráč vyberie dôvod (a môže pripísať poznámku),
// hlásenie ide do Firebase (reports) a admin ho uvidí v karte 📊 Hráči.
// Bez internetu sa hlásenie odloží (localStorage 'reportQueue') a pošle sa neskôr.
// Jednu úlohu nahlási hráč len raz, najviac 10 hlásení za deň.

import { state } from './state.js'
import { getTodayString } from './utils.js'
import { sendReport } from './firebase.js'

export const REASONS = {
  wrong:  '❌ Zlé riešenie',
  unclear: '🤔 Nejasná úloha',
  board:  '♟️ Zlá pozícia / chýba figúrka',
  other:  '💬 Iné',
}
const DAY_MAX = 10

const $ = id => document.getElementById(id)
const load = (k, d) => JSON.parse(localStorage.getItem(k) || d)
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v))
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

let puzzle = null // úloha, ktorú hráč práve nahlasuje

function dayInfo() {
  const d = load('reportDay', '{}')
  return d.day === getTodayString() ? d : { day: getTodayString(), n: 0 }
}

export function openReport() {
  const p = state.currentPuzzle
  const m = $('reportModal')
  if (!p || !p.fen || state.aiMode || state.mastersMode) return
  puzzle = { fen: p.fen, moves: Array.isArray(p.moves) ? p.moves.join(' ') : String(p.moves || ''), rating: p.rating }
  const done = load('reportedFens', '[]').includes(p.fen)
  const limit = dayInfo().n >= DAY_MAX
  m.innerHTML = `
    <div class="rp-head"><h2>🚩 Nahlásiť chybu v úlohe</h2><button class="rp-close" data-rp="close" title="Zavrieť">✕</button></div>
    ${done ? '<p class="rp-note">✅ Túto úlohu si už nahlásil. Ďakujeme!</p>'
      : limit ? `<p class="rp-note">Dnes si už poslal ${DAY_MAX} hlásení. Zajtra môžeš znova. 🙂</p>`
      : `<p class="rp-intro">Čo je s úlohou zlé? (rating ${esc(p.rating || '?')})</p>
        <div class="rp-reasons">${Object.entries(REASONS).map(([id, l], i) =>
          `<label><input type="radio" name="rpReason" value="${id}" ${i === 0 ? 'checked' : ''}> ${l}</label>`).join('')}</div>
        <textarea id="rpNote" maxlength="200" rows="3" placeholder="Poznámka (nemusíš): napr. „Lepší ťah je Dxf7“. Nepíš sem svoje meno."></textarea>
        <button class="rp-send" data-rp="send">📨 Poslať</button>`}`
  m.classList.add('open')
  $('reportBackdrop').classList.add('open')
}

export function closeReport() {
  $('reportModal').classList.remove('open')
  $('reportBackdrop').classList.remove('open')
}

async function send() {
  if (!puzzle) return
  const r = { ...puzzle, reason: document.querySelector('[name=rpReason]:checked').value, note: ($('rpNote').value || '').trim() }
  save('reportedFens', load('reportedFens', '[]').concat(r.fen).slice(-300))
  const d = dayInfo(); d.n++; save('reportDay', d)
  $('reportModal').innerHTML = `
    <div class="rp-head"><h2>🚩 Ďakujeme!</h2><button class="rp-close" data-rp="close" title="Zavrieť">✕</button></div>
    <p class="rp-note">Hlásenie sme dostali. Úlohu skontrolujeme. 🙏</p>`
  try { await sendReport(r) } catch { save('reportQueue', load('reportQueue', '[]').concat(r).slice(-20)) }
}

// odložené hlásenia (keď nebol internet)
async function flushQueue() {
  const q = load('reportQueue', '[]')
  if (!q.length || !navigator.onLine) return
  const left = []
  for (const r of q) { try { await sendReport(r) } catch { left.push(r) } }
  save('reportQueue', left)
}

export function initReport() {
  const m = $('reportModal')
  m.addEventListener('click', e => {
    const b = e.target.closest('[data-rp]')
    if (!b) return
    if (b.dataset.rp === 'close') closeReport()
    if (b.dataset.rp === 'send') send()
  })
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && m.classList.contains('open')) closeReport() })
  setTimeout(flushQueue, 15000)
}
