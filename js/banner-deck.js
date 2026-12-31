// 🎠 PÁS KARIET — karty nad šachovnicou (eventy, predsavzatie, téma dňa, noviny, tip, denná odmena)
// sa neukazujú všetky pod sebou, ale po jednej: každých 7 s ďalšia, bodkami alebo ‹ › sa dá prepnúť.
// Novo objavená karta (napr. denná odmena) sa ukáže hneď. Pri myši nad pásom sa neprepína.
// Moduly karty ukazujú/skrývajú po svojom (hidden / display) — tu sa len skryjú ostatné triedou .deck-off.

const ROTATE_MS = 7000
const $ = id => document.getElementById(id)

let activeId = null
let lastSwitch = 0
let seen = new Set()
let paused = false

const items = () => [...$('bannerDeck').children].filter(el => el.id !== 'bannerDots')

// ktoré karty by boli vidno, keby nebol pás (podľa ich vlastného skrývania)
function visible() {
  const all = items()
  all.forEach(el => el.classList.remove('deck-off'))
  const out = all.filter(el => !el.hidden && getComputedStyle(el).display !== 'none')
  return out
}

function show(id, list) {
  if (id !== activeId) {
    activeId = id
    lastSwitch = Date.now()
    const el = $(id)
    if (el) { el.classList.remove('deck-in'); void el.offsetWidth; el.classList.add('deck-in') }
  }
  list.forEach(el => el.classList.toggle('deck-off', el.id !== activeId))
  const dots = $('bannerDots')
  dots.hidden = list.length < 2
  const html = list.length < 2 ? '' : `<button class="bd-arrow" data-bd="prev" aria-label="Predošlá">‹</button>${list.map(el =>
    `<button class="bd-dot ${el.id === activeId ? 'on' : ''}" data-bd="${el.id}" aria-label="Karta"></button>`).join('')}<button class="bd-arrow" data-bd="next" aria-label="Ďalšia">›</button>`
  if (dots.dataset.h !== html) { dots.dataset.h = html; dots.innerHTML = html }
}

function tick(force) {
  const list = visible()
  if (!list.length) { activeId = null; $('bannerDots').hidden = true; return }
  const ids = list.map(el => el.id)
  const fresh = ids.find(id => !seen.has(id))
  seen = new Set(ids)
  let next = activeId
  if (fresh && lastSwitch) next = fresh // nová karta → hneď ju ukáž
  else if (!ids.includes(activeId)) next = ids[0]
  else if (!paused && Date.now() - lastSwitch >= ROTATE_MS && !force) next = ids[(ids.indexOf(activeId) + 1) % ids.length]
  show(next, list)
}

function step(dir) {
  const list = visible(), ids = list.map(el => el.id)
  if (!ids.length) return
  const i = Math.max(0, ids.indexOf(activeId))
  show(ids[(i + dir + ids.length) % ids.length], list)
}

export function initBannerDeck() {
  const deck = $('bannerDeck')
  if (!deck) return
  $('bannerDots').addEventListener('click', e => {
    const b = e.target.closest('[data-bd]')
    if (!b) return
    if (b.dataset.bd === 'prev') return step(-1)
    if (b.dataset.bd === 'next') return step(1)
    show(b.dataset.bd, visible())
  })
  deck.addEventListener('mouseenter', () => { paused = true })
  deck.addEventListener('mouseleave', () => { paused = false; lastSwitch = Date.now() })
  // potiahnutie prstom doľava / doprava
  let x0 = null
  deck.addEventListener('touchstart', e => { x0 = e.touches[0].clientX }, { passive: true })
  deck.addEventListener('touchend', e => {
    if (x0 === null) return
    const dx = e.changedTouches[0].clientX - x0
    x0 = null
    if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1)
  })
  tick(true)
  setInterval(() => tick(false), 1000)
}
