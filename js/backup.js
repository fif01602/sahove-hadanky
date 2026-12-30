// 💾 ZÁLOHA PROFILU — celý postup hráča (localStorage) sa dá uložiť do súboru a načítať
// späť, aj na inom zariadení. Súbor nikam neodchádza, kým ho hráč sám nepošle.
//  • Súbor: { app, v, date, name, data: { kľúč: hodnota }, sum } — sum odhalí poškodený súbor.
//  • Pred načítaním sa ukáže porovnanie „teraz / v zálohe“ a treba potvrdiť.
//  • Predošlý profil ostane v sessionStorage → dá sa vrátiť, kým je karta otvorená.
// Vychádza cez šťastnú hodinku (releases.js, id 'zaloha').

import { state, saveAll } from './state.js'
import { getTodayString } from './utils.js'
import { onRelease, isReleased } from './releases.js'

const ID = 'zaloha'
const APP = 'sachove-ulohy'
const LAST_KEY = 'lastBackupAt'
const UNDO_KEY = 'backupUndo'
const MAX_FILE = 10 * 1024 * 1024

// Patrí k zariadeniu alebo k testovaniu, nie k hráčovi — nezálohuje sa a pri načítaní sa nemení.
const SKIP = new Set(['adminTimeOffset', 'adminDevice', 'adminCodeNames', 'liveMsgSeen', 'statsDay', 'statsPend', 'mastersUnlockAll', 'releasedUpdates', 'releaseTimes', LAST_KEY, 'skipgc'])
// 'profiles' a 'profileData:…' = ostatné profily na zariadení (profiles.js) — do zálohy nepatria
export const isSkipped = k => SKIP.has(k) || k.endsWith('Preview') || k === 'profiles' || k.startsWith('profileData:')

const $ = id => document.getElementById(id)
let pending = null // overená záloha, ktorá čaká na potvrdenie
let message = ''

export const isBackupReleased = () => isReleased(ID)

// ---------- dáta ----------

function readAll() {
  const data = {}
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)
    if (!isSkipped(k)) data[k] = localStorage.getItem(k)
  }
  return data
}

// Kontrolný súčet (2× FNV-1a) nad kľúčmi v pevnom poradí
function checksum(data) {
  let a = 0x811c9dc5, b = 0x1000193
  for (const k of Object.keys(data).sort()) {
    const s = k + '\u0001' + data[k] + '\u0002'
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i)
      a = Math.imul(a ^ c, 0x01000193) >>> 0
      b = Math.imul(b ^ c, 0x85ebca6b) >>> 0
    }
  }
  return a.toString(36) + b.toString(36)
}

function makeBackup() {
  saveAll()
  const data = readAll()
  return { app: APP, v: 1, date: new Date().toISOString(), name: state.profileName, data, sum: checksum(data) }
}

// Vráti zálohu, alebo vyhodí chybu s textom pre hráča.
export function parseBackup(text) {
  let b
  try { b = JSON.parse(text) } catch { throw new Error('Tento súbor nie je záloha zo Šachových úloh.') }
  if (!b || b.app !== APP || !b.data || typeof b.data !== 'object' || Array.isArray(b.data)) throw new Error('Tento súbor nie je záloha zo Šachových úloh.')
  if (b.v !== 1) throw new Error('Záloha je z novšej verzie appky. Obnov stránku (Ctrl+F5) a skús to znova.')
  if (!Object.values(b.data).every(v => typeof v === 'string') || checksum(b.data) !== b.sum) throw new Error('Súbor je poškodený alebo upravený, nedá sa načítať.')
  return b
}

// Prepíše profil. Ak sa niečo nepodarí (napr. plné úložisko), vráti všetko späť.
function writeAll(data) {
  const before = readAll()
  const put = d => {
    Object.keys(readAll()).forEach(k => localStorage.removeItem(k))
    Object.entries(d).forEach(([k, v]) => { if (!isSkipped(k)) localStorage.setItem(k, v) })
  }
  try { put(data) } catch (e) { put(before); throw e }
}

// Po zápise už stará verzia appky (časovače, saveAll) nesmie nový profil prepísať.
function reloadNow() {
  Storage.prototype.setItem = () => {}
  location.reload()
}

// ---------- uloženie ----------

const fileName = () => `sachove-ulohy-zaloha-${getTodayString()}.json`
const makeFile = () => new File([JSON.stringify(makeBackup())], fileName(), { type: 'application/json' })

function markDone(text) {
  localStorage.setItem(LAST_KEY, String(Date.now()))
  message = text
  render()
}

function download() {
  const url = URL.createObjectURL(makeFile())
  const a = document.createElement('a')
  a.href = url
  a.download = fileName()
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
  markDone('✅ Záloha sa sťahuje. Nájdeš ju medzi stiahnutými súbormi.')
}

function canShare() {
  try { return !!navigator.canShare && navigator.canShare({ files: [new File(['{}'], 'x.json', { type: 'application/json' })] }) } catch { return false }
}

async function share() {
  try {
    await navigator.share({ files: [makeFile()], title: 'Záloha – Šachové úlohy' })
    markDone('✅ Záloha bola odoslaná.')
  } catch (e) {
    if (e.name === 'AbortError') return // hráč zdieľanie zavrel
    message = '❌ Poslať sa nepodarilo. Skús „Uložiť zálohu“.'
    render()
  }
}

// ---------- načítanie ----------

async function loadFile(file) {
  pending = null
  try {
    if (file.size > MAX_FILE) throw new Error('Súbor je príliš veľký na zálohu.')
    pending = parseBackup(await file.text())
    message = ''
  } catch (e) {
    message = '❌ ' + escapeHtml(e.message)
  }
  render()
}

function restore() {
  if (!pending) return
  saveAll()
  let undo = true
  try { sessionStorage.setItem(UNDO_KEY, JSON.stringify(readAll())) } catch { undo = false }
  // Bez možnosti vrátiť sa späť neprepisujeme
  if (!undo) { message = '❌ Nepodarilo sa odložiť terajší profil. Najprv si ho ulož cez „Uložiť zálohu“ a skús to v novej karte.'; render(); return }
  try { writeAll(pending.data) } catch {
    message = '❌ V prehliadači nie je dosť miesta. Tvoj profil ostal bez zmeny.'
    pending = null
    render()
    return
  }
  sessionStorage.setItem('backupRestored', '1')
  reloadNow()
}

function undoRestore() {
  const raw = sessionStorage.getItem(UNDO_KEY)
  if (!raw) return
  try { writeAll(JSON.parse(raw)) } catch { message = '❌ Vrátiť sa nepodarilo.'; render(); return }
  sessionStorage.removeItem(UNDO_KEY)
  reloadNow()
}

// ---------- vykreslenie ----------

function escapeHtml(t) {
  return String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

function summary(data) {
  const list = k => { try { const v = JSON.parse(data[k] || '[]'); return Array.isArray(v) ? v.length : 0 } catch { return 0 } }
  const num = (k, d = 0) => (parseInt(data[k], 10) || d).toLocaleString('sk-SK')
  return [
    ['👤 Meno', escapeHtml(data.profileName || 'Hráč')],
    ['🧩 Vyriešené úlohy', list('solvedPuzzleIds').toLocaleString('sk-SK')],
    ['📈 Rating', num('playerRating', 1000)],
    ['🪙 Mince', num('coins')],
    ['💎 Diamanty', num('diamonds')],
    ['🏅 Úspechy', list('unlockedAchievements')],
  ]
}

function lastText() {
  const t = parseInt(localStorage.getItem(LAST_KEY), 10)
  if (!t) return 'Zatiaľ nemáš žiadnu zálohu.'
  const days = Math.floor((Date.now() - t) / 86400000)
  return 'Posledná záloha: ' + (days <= 0 ? 'dnes' : days === 1 ? 'včera' : `pred ${days} dňami`)
}

function confirmHtml() {
  saveAll()
  const now = summary(readAll())
  const then = summary(pending.data)
  return `
    <p class="bk-note">Záloha z <b>${new Date(pending.date).toLocaleString('sk-SK', { dateStyle: 'medium', timeStyle: 'short' })}</b></p>
    <table class="bk-table"><tr><th></th><th>Teraz</th><th>V zálohe</th></tr>
      ${now.map(([l, v], i) => `<tr><td>${l}</td><td>${v}</td><td><b>${then[i][1]}</b></td></tr>`).join('')}</table>
    <p class="bk-warn">⚠️ Terajší profil sa nahradí zálohou.</p>
    <button class="bk-main" data-bk="restore">✅ Načítať zálohu</button>
    <button class="bk-alt" data-bk="cancel">Zrušiť</button>`
}

function mainHtml() {
  return `
    <p class="bk-note">Tvoj postup je uložený len v tomto prehliadači. Zálohou oň neprídeš a vieš ho preniesť aj do iného zariadenia.</p>
    <button class="bk-main" data-bk="download">⬇️ Uložiť zálohu</button>
    ${canShare() ? '<button class="bk-alt" data-bk="share">📤 Poslať zálohu</button>' : ''}
    <button class="bk-alt" data-bk="pick">⬆️ Načítať zálohu</button>
    ${sessionStorage.getItem(UNDO_KEY) ? '<button class="bk-alt" data-bk="undo">↩️ Vrátiť predošlý profil</button>' : ''}
    <p class="bk-note">${lastText()}</p>
    <details class="bk-help"><summary>Ako prenesiem profil do mobilu?</summary>
      <ol><li>Na počítači klikni na <b>Uložiť zálohu</b>.</li><li>Súbor si pošli do mobilu, napríklad e-mailom.</li>
      <li>V mobile otvor túto stránku a zvoľ <b>Načítať zálohu</b>.</li></ol>
      <p>Profily sa neprepájajú: potom hraj len na jednom zariadení, alebo si zálohu prenes znova.</p></details>`
}

function render() {
  const el = $('backupModal')
  if (!el.classList.contains('open')) return
  el.innerHTML = `
    <div class="bk-head"><h2>💾 Záloha profilu</h2><button class="bk-close" data-bk="close" title="Zavrieť">✕</button></div>
    ${message ? `<div class="bk-msg">${message}</div>` : ''}
    ${pending ? confirmHtml() : mainHtml()}
    <input type="file" id="backupFile" accept=".json,application/json" hidden>`
}

export function openBackup() {
  if (!isBackupReleased()) return
  ;['menuPanel', 'menuBackdrop'].forEach(id => { const n = $(id); if (n) n.classList.remove('open') })
  pending = null
  message = ''
  $('backupModal').classList.add('open')
  $('backupBackdrop').classList.add('open')
  render()
}

export function closeBackup() {
  pending = null
  $('backupModal').classList.remove('open')
  $('backupBackdrop').classList.remove('open')
}

function updateButton() {
  const b = $('backupBtn')
  if (b) b.style.display = isBackupReleased() ? '' : 'none'
}

export function initBackup() {
  const modal = $('backupModal')
  modal.addEventListener('click', e => {
    const b = e.target.closest('[data-bk]')
    if (!b) return
    const a = b.dataset.bk
    if (a === 'close') closeBackup()
    else if (a === 'download') download()
    else if (a === 'share') share()
    else if (a === 'pick') $('backupFile').click()
    else if (a === 'restore') restore()
    else if (a === 'undo') undoRestore()
    else if (a === 'cancel') { pending = null; message = ''; render() }
  })
  modal.addEventListener('change', e => {
    if (e.target.id === 'backupFile' && e.target.files[0]) loadFile(e.target.files[0])
  })
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modal.classList.contains('open')) closeBackup()
  })
  updateButton()
  onRelease(ID, updateButton)
  if (sessionStorage.getItem('backupRestored')) {
    sessionStorage.removeItem('backupRestored')
    openBackup()
    message = '🎉 Záloha je načítaná! Ak to nie je správny profil, môžeš vrátiť predošlý.'
    render()
  }
}
