// ▦ MENU 🎮 HRY AKO DLAŽDICE — skupiny (.gm-group) s mriežkou tlačidiel (.gm-grid).
//  • Každé tlačidlo sa rozdelí na veľkú ikonu (.tl-ic) a názov (.tl-name). Moduly ďalej menia
//    text tlačidiel po svojom (textContent) — MutationObserver ho zakaždým znova rozdelí.
//  • 🔍 hľadanie: filtruje dlaždice podľa názvu (bez diakritiky).
//  • ⭐ Najčastejšie: 3 režimy, na ktoré hráč kliká najviac (localStorage 'modeUse').
//  • Skupina bez viditeľnej dlaždice sa skryje.
//  • Vychádza spolu s Exploring Masters (6. 1. 2027 20:00; na localhoste aj ?masters=1).
//    Dovtedy má panel triedu .gm-old = vyzerá ako pôvodný zoznam tlačidiel.

const $ = id => document.getElementById(id)
const norm = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('sk', { granularity: 'grapheme' }) : null
const FAV_N = 3
const RELEASE = '2027-01-06T20:00:00' // = MASTERS_RELEASE v masters.js
const released = () => Date.now() >= new Date(RELEASE).getTime() || localStorage.getItem('mastersPreview') === '1'

const tiles = () => [...document.querySelectorAll('#gamesMenuPanel .gm-grid:not(#gmFav) > button')]
const isShown = el => !el.hidden && el.style.display !== 'none' && getComputedStyle(el).display !== 'none'

// „🎡 Koleso šťastia“ → <span class="tl-ic">🎡</span><span class="tl-name"> Koleso šťastia</span>
// (textContent ostane rovnaký, takže moduly, ktoré text porovnávajú, nič nespozorujú)
function split(btn) {
  const text = btn.textContent.trim()
  const ic = btn.querySelector(':scope > .tl-ic')
  if (ic && btn.children.length === 2 && ic.textContent + btn.children[1].textContent === btn.textContent) return
  const first = seg ? [...seg.segment(text)][0]?.segment || '' : Array.from(text)[0] || ''
  const rest = text.slice(first.length)
  btn.innerHTML = ''
  const a = document.createElement('span'); a.className = 'tl-ic'; a.textContent = first
  const b = document.createElement('span'); b.className = 'tl-name'; b.textContent = rest
  btn.append(a, b)
}

const uses = () => JSON.parse(localStorage.getItem('modeUse') || '{}')

function renderFav(searching) {
  const box = $('gmFav'), group = $('gmFavGroup')
  const u = uses()
  const top = tiles().filter(b => isShown(b) && !b.disabled && u[b.dataset.action])
    .sort((a, b) => u[b.dataset.action] - u[a.dataset.action]).slice(0, FAV_N)
  group.hidden = searching || top.length < 2
  const html = top.map(b => {
    const cs = getComputedStyle(b) // rovnaké farby ako pôvodná dlaždica (tie sú v CSS podľa id)
    const style = `background:${cs.background};border-color:${cs.borderColor};color:${cs.color}`.replace(/"/g, "'")
    return `<button data-action="${b.dataset.action}"${b.dataset.arg ? ` data-arg="${b.dataset.arg}"` : ''} style="${style}">${b.innerHTML}</button>`
  }).join('')
  if (box.dataset.h !== html) { box.dataset.h = html; box.innerHTML = html }
}

function refresh() {
  const old = !released()
  const panel = $('gamesMenuPanel')
  panel.classList.toggle('gm-old', old)
  const det = panel.querySelector('.gm-settings')
  if (det && old) det.open = true
  const q = old ? '' : norm(($('gmSearch') || {}).value || '').trim()
  tiles().forEach(b => b.classList.toggle('gm-miss', !!q && !norm(b.textContent).includes(q)))
  document.querySelectorAll('#gamesMenuPanel .gm-group').forEach(g => {
    if (g.id === 'gmFavGroup') return
    g.hidden = !tiles().some(b => b.closest('.gm-group') === g && isShown(b) && !b.classList.contains('gm-miss'))
  })
  renderFav(!!q)
  const none = $('gmNone')
  if (none) none.hidden = !q || tiles().some(b => isShown(b) && !b.classList.contains('gm-miss'))
}

export function initGamesMenu() {
  const panel = $('gamesMenuPanel')
  if (!panel) return
  // moduly niekedy tlačidlo „ukážu“ cez display: inline-block — v mriežke musí ostať flex
  const fixDisplay = b => { if (b.style.display && b.style.display !== 'none') b.style.display = '' }
  const obs = new MutationObserver(list => {
    const btns = new Set(list.map(m => (m.target.nodeType === 1 ? m.target : m.target.parentElement)?.closest('.gm-grid > button')).filter(Boolean))
    btns.forEach(b => { if (!b.closest('#gmFav')) { fixDisplay(b); split(b) } })
  })
  tiles().forEach(b => { fixDisplay(b); split(b); obs.observe(b, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['style'] }) })
  // počítanie obľúbených: klik na dlaždicu (aj v ⭐)
  panel.addEventListener('click', e => {
    const b = e.target.closest('.gm-grid > button[data-action]')
    if (!b) return
    const u = uses()
    u[b.dataset.action] = (u[b.dataset.action] || 0) + 1
    localStorage.setItem('modeUse', JSON.stringify(u))
  }, true)
  const s = $('gmSearch')
  if (s) {
    s.insertAdjacentHTML('afterend', '<p id="gmNone" class="gm-none" hidden>Nič sa nenašlo 🤔</p>')
    s.addEventListener('input', refresh)
  }
  refresh()
  setInterval(refresh, 1500) // moduly ukazujú/skrývajú tlačidlá po svojom
}
