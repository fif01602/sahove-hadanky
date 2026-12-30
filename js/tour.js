// 👋 NÁVOD PRE NOVÝCH HRÁČOV — krátka prehliadka appky pri prvom spustení.
// Postupne zvýrazní dôležité časti (šachovnica, nápoveda, mince, obchod, hry…)
// a pri každej ukáže krátke vysvetlenie. Spustí sa len novému hráčovi
// (ešte nič nevyriešil); kedykoľvek sa dá pustiť znova z Menu → ❓ Návod.
// Za prvé dokončenie dostane hráč malú odmenu.

import { state, saveAll } from './state.js'
import { addCoins } from './coins.js'

const REWARD_COINS = 20

// sel = čo zvýrazniť (null = okno v strede); kroky so skrytým prvkom sa preskočia
const STEPS = [
  { sel: null, title: '👋 Vitaj v Šachových úlohách!',
    text: 'Ukážem ti v pár krokoch, ako appka funguje. Zaberie to necelú minútu.' },
  { sel: '#board', title: '♟ Šachovnica',
    text: 'Tu riešiš úlohy. Nájdi najlepší ťah — figúrku <b>potiahni</b> alebo na ňu <b>klikni</b> a potom klikni na cieľové políčko. Súper odpovie sám.' },
  { sel: '#hintBtn', title: '💡 Nápoveda',
    text: 'Keď si nevieš rady, nápoveda ti ukáže, ktorou figúrkou ťahať (1 za deň je zadarmo, ďalšie z balíčkov v obchode). Za úlohu s nápovedou však dostaneš menej.' },
  { sel: '#wallet', title: '🪙 Mince a 💎 diamanty',
    text: 'Za vyriešené úlohy, výzvy a achievementy zbieraš mince a diamanty. Šípkami ⇄ si ich môžeš vymeniť.' },
  { sel: '#shopBtn', title: '🛒 Obchod',
    text: 'Za mince a diamanty si kúpiš ikony, rámčeky, figúrky, šachovnice či efekty. Nájdeš tu aj kartu 🎟️ na promo kódy.' },
  { sel: '#streakBtn', title: '🔥 Séria dní',
    text: 'Vyrieš aspoň jednu úlohu každý deň a tvoja séria porastie. Za sériu sú odmeny — nevynechaj ani deň!' },
  { sel: '#gamesMenuToggle', title: '🎮 Hry',
    text: 'Tu sú ďalšie módy: denná výzva, Puzzle Rush, hra proti počítaču, koncovky a ďalšie.' },
  { sel: '#menuToggle', title: '☰ Menu',
    text: 'V Menu si nastavíš obtiažnosť a témy úloh (napr. mat v 2 či vidlička) a nájdeš štatistiky, odznaky a históriu.' },
  { sel: '#eventBanner', title: '🎉 Eventy',
    text: 'Počas eventov sú tu špeciálne minihry a exkluzívne odmeny. Kalendár 📅 vedľa obchodu ukáže, čo príde ďalej.' },
  { sel: null, title: '🚀 Môžeš začať!',
    text: 'To je všetko. Veľa šťastia pri riešení! Návod si kedykoľvek pustíš znova v Menu → ❓ Návod.' },
]

let steps = []
let i = 0
let els = null

const visible = el => el && el.offsetParent !== null && el.getBoundingClientRect().width > 0

// main.js po štarte — nový hráč (nič nevyriešil, návod ešte nevidel) dostane návod sám
export function maybeStartTour() {
  if (state.tourDone || state.solvedPuzzleIds.length > 0) return
  setTimeout(() => {
    // prišiel cez odkaz na duel alebo kód (otvorené okno) — návod by ho prekryl;
    // ukáže sa pri ďalšej návšteve (alebo cez Menu → ❓ Návod)
    if (document.querySelector('.mx-modal.open, #shopModal.open')) return
    startTour()
  }, 600)
}

export function startTour() {
  // zavri bočné panely, nech nič nezakrýva
  ;['menuPanel', 'menuBackdrop', 'gamesMenuPanel', 'gamesMenuBackdrop'].forEach(id => {
    const p = document.getElementById(id)
    if (p) p.style.display = 'none'
  })
  steps = STEPS.filter(s => !s.sel || visible(document.querySelector(s.sel)))
  i = 0
  if (!els) build()
  els.root.hidden = false
  document.addEventListener('keydown', onKey)
  window.addEventListener('resize', place)
  show()
}

function build() {
  const root = document.createElement('div')
  root.id = 'tour'
  root.hidden = true
  root.innerHTML = `
    <div class="tour-shade"></div>
    <div class="tour-spot"></div>
    <div class="tour-card glass" role="dialog" aria-live="polite">
      <div class="tour-title"></div>
      <div class="tour-text"></div>
      <div class="tour-foot">
        <span class="tour-dots"></span>
        <span class="tour-btns">
          <button data-tour="skip" class="tour-skip">Preskočiť</button>
          <button data-tour="back">←</button>
          <button data-tour="next" class="tour-next">Ďalej →</button>
        </span>
      </div>
    </div>`
  document.body.appendChild(root)
  els = { root, spot: root.querySelector('.tour-spot'), shade: root.querySelector('.tour-shade'), card: root.querySelector('.tour-card') }
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-tour]')
    if (!b) return
    const a = b.dataset.tour
    if (a === 'next') next()
    else if (a === 'back' && i > 0) { i--; show() }
    else if (a === 'skip') finish(false)
  })
}

function onKey(e) {
  if (e.key === 'Escape') finish(false)
  else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); next() }
  else if (e.key === 'ArrowLeft' && i > 0) { i--; show() }
}

function next() {
  if (i < steps.length - 1) { i++; show() } else finish(true)
}

function show() {
  const s = steps[i]
  const c = els.card
  c.querySelector('.tour-title').innerHTML = s.title
  c.querySelector('.tour-text').innerHTML = s.text
  c.querySelector('.tour-dots').innerHTML = steps.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')
  c.querySelector('[data-tour=back]').style.visibility = i > 0 ? '' : 'hidden'
  c.querySelector('[data-tour=skip]').style.visibility = i < steps.length - 1 ? '' : 'hidden'
  c.querySelector('.tour-next').textContent = i === steps.length - 1 ? (state.tourDone ? 'Hotovo ✓' : `Hotovo · 🪙 +${REWARD_COINS}`) : 'Ďalej →'
  const el = s.sel && document.querySelector(s.sel)
  // okamžitý posun (nie plynulý) — kartu tak vieme umiestniť hneď a presne
  if (el) el.scrollIntoView({ block: 'center' })
  place()
}

// zvýraznenie (diera v tieni) + karta pod alebo nad prvkom
function place() {
  if (!els || els.root.hidden) return
  const s = steps[i]
  const el = s.sel && document.querySelector(s.sel)
  const c = els.card
  if (!el) {
    els.spot.style.display = 'none'
    els.shade.style.display = ''
    c.style.left = '50%'
    c.style.top = '50%'
    c.style.transform = 'translate(-50%, -50%)'
    return
  }
  const r = el.getBoundingClientRect()
  const pad = 6
  els.shade.style.display = 'none' // tieň robí box-shadow zvýraznenia
  Object.assign(els.spot.style, {
    display: '', left: r.left - pad + 'px', top: r.top - pad + 'px',
    width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px',
  })
  c.style.transform = 'none'
  const cw = c.offsetWidth, ch = c.offsetHeight, vw = innerWidth, vh = innerHeight
  let top, left
  // vysoký prvok (šachovnica) na širokej obrazovke → karta vedľa neho
  if (r.height > vh * 0.4 && vw - r.right - 14 >= cw + 8) {
    c.style.left = r.right + 14 + 'px'
    c.style.top = Math.min(Math.max(8, r.top + r.height / 2 - ch / 2), vh - ch - 8) + 'px'
    return
  }
  if (r.bottom + 14 + ch <= vh - 8) top = r.bottom + 14        // pod prvok
  else if (r.top - ch - 14 >= 8) top = r.top - ch - 14         // nad prvok
  if (top !== undefined) {
    left = Math.min(Math.max(8, r.left + r.width / 2 - cw / 2), vw - cw - 8)
  } else {
    // veľký prvok (šachovnica): vedľa neho, inak dolu cez okraj
    top = Math.min(Math.max(8, r.top + r.height / 2 - ch / 2), vh - ch - 8)
    if (vw - r.right - 14 >= cw + 8) left = r.right + 14
    else if (r.left - 14 >= cw + 8) left = r.left - cw - 14
    else { left = (vw - cw) / 2; top = vh - ch - 8 }
  }
  c.style.left = left + 'px'
  c.style.top = top + 'px'
}

function finish(completed) {
  els.root.hidden = true
  document.removeEventListener('keydown', onKey)
  window.removeEventListener('resize', place)
  if (completed && !state.tourDone) addCoins(REWARD_COINS)
  state.tourDone = true
  saveAll()
}
