// 🎬 CUTSCÉNY EVENTOV — krátky „film“ cez celú obrazovku pri prvom otvorení hry počas eventu.
// Motor je spoločný; každý event má v CUTSCENES svoje scény (čas štartu, HTML, text na písanie,
// prípadne enter(layer) s vlastnou animáciou) a záverečné tlačidlo, ktoré event otvorí.
//   🏛️ masters  — Exploring Masters, 30 s, od 6. 1. 2027 20:00 (?masters=1)
//   🎭 fasiangy — Fašiangy, od 5. 2. 2027 20:00 (?fasiangy=1)
//   💘 valentin — Valentín, od 12. 2. 2027 20:00 (?valentin=1)
// Každú uvidí hráč (profil) raz; preskočiť: ⏭, Esc, medzerník. Admin ich pustí v 🌟 Sezóny.
// Nový event: pridaj položku do CUTSCENES (+ farby v css/cutscene.css cez .cs-theme-<id>).

import { soundAchievement, soundCorrect } from './audio.js'

const ms = t => new Date(t).getTime()
const on = (start, end, preview) => (Date.now() >= ms(start) || localStorage.getItem(preview) === '1') && Date.now() < ms(end)

const MASTERS = [
  { p: '♚', n: 'Paul Morphy', y: '1837' }, { p: '♛', n: 'José Raúl Capablanca', y: '1888' },
  { p: '♜', n: 'Michail Tal', y: '1936' }, { p: '♝', n: 'Bobby Fischer', y: '1943' },
  { p: '♞', n: 'Judit Polgárová', y: '1976' }, { p: '♔', n: 'Garri Kasparov', y: '1963' },
  { p: '♕', n: 'Magnus Carlsen', y: '1990' },
]
const rain = (icons, n = 18) => Array.from({ length: n }, (_, i) =>
  `<i style="left:${5 + (i * 53) % 90}%;animation-delay:${(i % 6) * 0.3}s">${icons[i % icons.length]}</i>`).join('')

export const CUTSCENES = {
  masters: {
    name: '🏛️ Exploring Masters', key: 'emCutscene', length: 27000,
    when: () => on('2027-01-06T20:00:00', '2027-02-16T20:00:00', 'mastersPreview'),
    scenes: [
      { t: 0, id: 'night', html: '<div class="cs-board"></div><p></p>', type: 'Kedysi dávno… žili veľkí majstri šachu.' },
      { t: 4000, id: 'temple', sound: 1800, html: `
        <svg viewBox="0 0 300 190" class="cs-temple-svg" aria-hidden="true">
          <polygon points="150,10 290,70 10,70" fill="url(#csGold)"/><rect x="20" y="70" width="260" height="12" fill="#fcd34d"/>
          ${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${34 + i * 45}" y="86" width="16" height="84" rx="3" fill="#fde68a"/>`).join('')}
          <rect x="10" y="170" width="280" height="14" fill="#fcd34d"/>
          <defs><linearGradient id="csGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fef3c7"/><stop offset="1" stop-color="#f59e0b"/></linearGradient></defs>
        </svg><h1>EXPLORING MASTERS</h1><p class="cs-sub">Chrám veľkých majstrov sa otvára…</p>` },
      { t: 9000, id: 'masters', html: '<h2>108 majstrov. Stovky slávnych partií.</h2><div class="cs-list"></div>',
        enter: (layer, later) => MASTERS.forEach((m, i) => later(300 + i * 1050, () => {
          layer.querySelector('.cs-list').insertAdjacentHTML('beforeend', `<div class="cs-m"><b>${m.p}&#xFE0E;</b><span>${m.n}</span><small>${m.y}</small></div>`)
          soundCorrect()
        })) },
      { t: 17000, id: 'duel', html: '<div class="cs-army">' + '♜♞♝♛♚♝♞♜'.split('').map(c => `<b>${c}</b>`).join('') + '</div><p></p>', type: 'Ich partie čakajú na teba. Dokážeš hrať ako oni?' },
      { t: 22000, id: 'pass', html: `<div class="cs-rain">${rain(['⭐'])}</div><div class="cs-box">🎖️ Pass · 100 úrovní<br><span>⭐ hviezdy · 🏆 trofeje · titul <b>Majster</b></span></div>` },
    ],
    end: { title: '🏛️ EXPLORING MASTERS', text: 'Hraj partie majstrov, nájdi ich najlepšie ťahy a staň sa ich žiakom.', btn: '🏛️ Vstúpiť do chrámu',
      go: async () => (await import('./masters.js')).openMastersPicker() },
  },

  fasiangy: {
    name: '🎭 Fašiangy', key: 'fasCutscene', length: 20000,
    when: () => on('2027-02-05T20:00:00', '2027-02-10T00:00:00', 'fasiangyPreview'),
    scenes: [
      { t: 0, id: 'snow', html: `<div class="cs-rain cs-slow">${rain(['❄️', '❅', '❆'])}</div><p></p>`, type: 'Zima je dlhá… ale v dedine sa niečo chystá.' },
      { t: 5000, id: 'masks', sound: 300, html: '<div class="cs-parade"><b>🎭</b><b>🤡</b><b>👑</b><b>🦊</b><b>🐻</b></div><h1>FAŠIANGY!</h1>' },
      { t: 10000, id: 'collect', html: `<div class="cs-rain">${rain(['🎊', '🎉', '🎭'])}</div><div class="cs-box">🎭 Za každú úlohu <b>masky</b><br><span>bez chyby ešte jedna navyše</span></div>` },
      { t: 15000, id: 'donut', sound: 200, html: '<div class="cs-big-ic">🍩</div><p></p>', type: 'Šiškový utorok 9. 2.: všetky masky 2×!' },
    ],
    end: { title: '🎭 FAŠIANGY', text: 'Zbieraj masky a kúp si v karnevalovom obchode ikony, rámik aj Karnevalovú šachovnicu. Do 9. 2.!', btn: '🎭 Ideme na karneval',
      go: async () => (await import('./fasiangy.js')).openFasiangy() },
  },

  valentin: {
    name: '💘 Valentín', key: 'valCutscene', length: 20000,
    when: () => on('2027-02-12T20:00:00', '2027-02-15T20:00:00', 'valentinPreview'),
    scenes: [
      { t: 0, id: 'hearts', html: `<div class="cs-rain cs-up">${rain(['💖', '💗', '💕', '💘'])}</div><p></p>`, type: 'Na šachovnici je cítiť lásku…' },
      { t: 5000, id: 'bishop', sound: 600, html: '<div class="cs-bishop"><b>♝&#xFE0E;</b><span>💖</span><span>💖</span><span>💖</span></div><h1>VALENTÍN</h1>' },
      { t: 10000, id: 'game', html: '<div class="cs-box">🏹 Strelec a srdiečka<br><span>6 ťahov strelcom · pozbieraj všetkých 5 💖</span></div><p></p>', type: 'Za úlohy bez chyby zbieraš 💝 srdiečka.' },
      { t: 15000, id: 'shop', html: '<div class="cs-parade"><b>🌹</b><b>🧸</b><b>💌</b><b>🍫</b><b>💘</b></div><p class="cs-sub">Limitovaný obchod · Valentínska šachovnica</p>' },
    ],
    end: { title: '💘 VALENTÍN', text: 'Zbieraj srdiečka, zahraj si Strelca a srdiečka a kúp si limitované veci. Do 15. 2.!', btn: '💘 Poďme na to',
      go: async () => (await import('./valentin.js')).openValentin() },
  },
}

let timers = []
let el = null
let cur = null

const later = (t, fn) => timers.push(setTimeout(fn, t))

function typeText(node, text, step = 45) {
  node.textContent = ''
  if (document.body.classList.contains('no-animations')) { node.textContent = text; return }
  ;[...text].forEach((ch, i) => later(i * step, () => { node.textContent += ch }))
}

function showScene(i) {
  if (!el) return
  const sc = i < cur.scenes.length ? cur.scenes[i] : null
  el.dataset.scene = sc ? sc.id : 'end'
  el.querySelectorAll('.cs-layer').forEach((l, j) => l.classList.toggle('on', j === (sc ? i : cur.scenes.length)))
  if (!sc) return soundAchievement()
  const layer = el.querySelectorAll('.cs-layer')[i]
  if (sc.type) typeText(layer.querySelector('p'), sc.type)
  if (sc.sound !== undefined) later(sc.sound, soundAchievement)
  if (sc.enter) sc.enter(layer, later)
}

export function playCutscene(id = 'masters') {
  closeCutscene()
  cur = CUTSCENES[id]
  if (!cur) return
  el = document.createElement('div')
  el.id = 'cutscene'
  el.className = 'cs-theme-' + id
  el.innerHTML = `<div class="cs-sky"></div>
    ${cur.scenes.map(sc => `<div class="cs-layer cs-${sc.id}">${sc.html}</div>`).join('')}
    <div class="cs-layer cs-end"><h1>${cur.end.title}</h1><p class="cs-sub">${cur.end.text}</p>
      <button class="cs-go" data-cs="go">${cur.end.btn}</button><button class="cs-later" data-cs="close">Neskôr</button></div>
    <button class="cs-skip" data-cs="skip">⏭ Preskočiť</button>
    <div class="cs-progress"><i style="animation-duration:${cur.length / 1000}s"></i></div>`
  document.body.appendChild(el)
  const go = cur.end.go
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-cs]')
    if (!b) return
    if (b.dataset.cs === 'skip') return jumpToEnd()
    closeCutscene()
    if (b.dataset.cs === 'go') go()
  })
  localStorage.setItem(cur.key, '1')
  cur.scenes.forEach((sc, i) => later(sc.t, () => showScene(i)))
  later(cur.length, () => showScene(cur.scenes.length))
  requestAnimationFrame(() => el && el.classList.add('cs-run'))
}

function jumpToEnd() {
  timers.forEach(clearTimeout)
  timers = []
  el.classList.add('cs-skipped')
  showScene(cur.scenes.length)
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
  // prvé otvorenie počas eventu (kontrola každých 30 s — aj keď je hra otvorená pri štarte eventu)
  const check = () => {
    if (el || document.querySelector('.mx-modal.open, .mx-modal.pr-locked')) return
    const id = Object.keys(CUTSCENES).find(k => localStorage.getItem(CUTSCENES[k].key) !== '1' && CUTSCENES[k].when())
    if (id) playCutscene(id)
  }
  setTimeout(check, 2000)
  setInterval(check, 30000)
}
