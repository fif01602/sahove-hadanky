// 🎬 CUTSCÉNA EXPLORING MASTERS — 30 s cez celú obrazovku, raz pri prvom otvorení po štarte
// (6. 1. 2027 20:00; na localhoste aj ?masters=1). Preskočiť: ⏭, Esc alebo medzerník.
// Znova sa dá pustiť z admin panela (🌟 Sezóny → 🎬 Prehrať cutscénu).
// Scény (sekundy): 0 noc · 4 chrám · 9 majstri · 17 výzva · 22 pass · 27 koniec s tlačidlom.
// Všetko je CSS/SVG (css/cutscene.css), pri vypnutých animáciách len prechody textov.
// localStorage 'emCutscene' = '1' → už videl.

import { soundAchievement, soundCorrect } from './audio.js'

const RELEASE = '2027-01-06T20:00:00' // = MASTERS_RELEASE v masters.js
const released = () => Date.now() >= new Date(RELEASE).getTime() || localStorage.getItem('mastersPreview') === '1'

const MASTERS = [
  { p: '♚', n: 'Paul Morphy', y: '1837' }, { p: '♛', n: 'José Raúl Capablanca', y: '1888' },
  { p: '♜', n: 'Michail Tal', y: '1936' }, { p: '♝', n: 'Bobby Fischer', y: '1943' },
  { p: '♞', n: 'Judit Polgárová', y: '1976' }, { p: '♔', n: 'Garri Kasparov', y: '1963' },
  { p: '♕', n: 'Magnus Carlsen', y: '1990' },
]
// [čas v ms, scéna]
const TIMELINE = [[0, 'night'], [4000, 'temple'], [9000, 'masters'], [17000, 'duel'], [22000, 'pass'], [27000, 'end']]

let timers = []
let el = null

function typeText(node, text, ms = 45) {
  node.textContent = ''
  if (document.body.classList.contains('no-animations')) { node.textContent = text; return }
  ;[...text].forEach((ch, i) => timers.push(setTimeout(() => { node.textContent += ch }, i * ms)))
}

function scene(name) {
  if (!el) return
  el.dataset.scene = name
  const $ = s => el.querySelector(s)
  if (name === 'night') typeText($('.cs-night p'), 'Kedysi dávno… žili veľkí majstri šachu.')
  if (name === 'temple') timers.push(setTimeout(soundAchievement, 1800))
  if (name === 'masters') {
    const list = $('.cs-list')
    list.innerHTML = ''
    MASTERS.forEach((m, i) => timers.push(setTimeout(() => {
      list.insertAdjacentHTML('beforeend', `<div class="cs-m"><b>${m.p}&#xFE0E;</b><span>${m.n}</span><small>${m.y}</small></div>`)
      soundCorrect()
    }, 300 + i * 1050)))
  }
  if (name === 'duel') typeText($('.cs-duel p'), 'Ich partie čakajú na teba. Dokážeš hrať ako oni?')
  if (name === 'pass') {
    const sky = $('.cs-stars')
    sky.innerHTML = Array.from({ length: 18 }, (_, i) => `<i style="left:${5 + (i * 53) % 90}%;animation-delay:${(i % 6) * 0.25}s">⭐</i>`).join('')
  }
  if (name === 'end') soundAchievement()
}

export function playCutscene() {
  closeCutscene()
  el = document.createElement('div')
  el.id = 'cutscene'
  el.innerHTML = `
    <div class="cs-sky"></div>
    <div class="cs-layer cs-night"><div class="cs-board"></div><p></p></div>
    <div class="cs-layer cs-temple">
      <svg viewBox="0 0 300 190" class="cs-temple-svg" aria-hidden="true">
        <polygon points="150,10 290,70 10,70" fill="url(#csGold)"/>
        <rect x="20" y="70" width="260" height="12" fill="#fcd34d"/>
        ${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${34 + i * 45}" y="86" width="16" height="84" rx="3" fill="#fde68a"/>`).join('')}
        <rect x="10" y="170" width="280" height="14" fill="#fcd34d"/>
        <defs><linearGradient id="csGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fef3c7"/><stop offset="1" stop-color="#f59e0b"/></linearGradient></defs>
      </svg>
      <h1>EXPLORING MASTERS</h1>
      <p>Chrám veľkých majstrov sa otvára…</p>
    </div>
    <div class="cs-layer cs-masters"><h2>108 majstrov. Stovky slávnych partií.</h2><div class="cs-list"></div></div>
    <div class="cs-layer cs-duel"><div class="cs-army"><b>♜</b><b>♞</b><b>♝</b><b>♛</b><b>♚</b><b>♝</b><b>♞</b><b>♜</b></div><p></p></div>
    <div class="cs-layer cs-pass"><div class="cs-stars"></div><div class="cs-pass-box">🎖️ Pass · 100 úrovní<br><span>⭐ hviezdy · 🏆 trofeje · titul <b>Majster</b></span></div></div>
    <div class="cs-layer cs-end">
      <h1>🏛️ EXPLORING MASTERS</h1>
      <p>Hraj partie majstrov, nájdi ich najlepšie ťahy a staň sa ich žiakom.</p>
      <button class="cs-go" data-cs="go">🏛️ Vstúpiť do chrámu</button>
      <button class="cs-later" data-cs="close">Neskôr</button>
    </div>
    <button class="cs-skip" data-cs="skip">⏭ Preskočiť</button>
    <div class="cs-progress"><i></i></div>`
  document.body.appendChild(el)
  el.addEventListener('click', async e => {
    const b = e.target.closest('[data-cs]')
    if (!b) return
    if (b.dataset.cs === 'skip') return jumpToEnd()
    closeCutscene()
    if (b.dataset.cs === 'go') {
      const m = await import('./masters.js')
      m.openMastersPicker()
    }
  })
  localStorage.setItem('emCutscene', '1')
  TIMELINE.forEach(([t, name]) => timers.push(setTimeout(() => scene(name), t)))
  requestAnimationFrame(() => el && el.classList.add('cs-run'))
}

function jumpToEnd() {
  timers.forEach(clearTimeout)
  timers = []
  el.classList.add('cs-skipped')
  scene('end')
}

export function closeCutscene() {
  timers.forEach(clearTimeout)
  timers = []
  if (el) el.remove()
  el = null
}

export function initCutscene() {
  document.addEventListener('keydown', e => {
    if (!el) return
    if (e.key === 'Escape' || e.key === ' ') { e.preventDefault(); el.dataset.scene === 'end' ? closeCutscene() : jumpToEnd() }
  })
  // prvé otvorenie po štarte Exploring Masters (kontrola každých 30 s — aj keď je hra otvorená o 20:00)
  const check = () => {
    if (el || localStorage.getItem('emCutscene') === '1' || !released()) return
    if (document.querySelector('.mx-modal.open, .mx-modal.pr-locked')) return // najprv nech dokončí, čo robí
    playCutscene()
  }
  setTimeout(check, 2000)
  setInterval(check, 30000)
}
