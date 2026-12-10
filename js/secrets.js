// 🔍 SKRYTÉ KÓDY — drobné tajomstvá pre pozorných hráčov. Každý kód sa uplatní
// v obchode (🎟️ Kódy, promo.js); za všetky štyri je achievement „Detektív kódov“.
//   1. úplný spodok Menu (index.html, .menu-secret)
//   2. 7 klikov na figúrku ♟ v nadpise
//   3. drobný text v obchode na karte ❄️ Zmrazovače (shop.js)
//   4. drobný text na spodku kalendára eventov (event-calendar.js)
// Všetky fungujú aj na mobile.

const LOGO_CLICKS = 7
let clicks = 0
let clickTimer = null

export function initSecrets() {
  const h1 = document.querySelector('h1')
  if (h1) {
    // figúrku v nadpise obalíme, aby sa na ňu dalo klikať samostatne
    h1.innerHTML = h1.innerHTML.replace('♟', '<span id="logoPawn">♟</span>')
    document.getElementById('logoPawn')?.addEventListener('click', onPawnClick)
  }
}

function onPawnClick() {
  clicks++
  clearTimeout(clickTimer)
  clickTimer = setTimeout(() => { clicks = 0 }, 1500) // kliky musia ísť rýchlo za sebou
  const pawn = document.getElementById('logoPawn')
  pawn.classList.remove('wiggle')
  void pawn.offsetWidth
  pawn.classList.add('wiggle')
  if (clicks < LOGO_CLICKS) return
  clicks = 0
  showSecretToast('🤫 Našiel si tajomstvo! Kód: <b>SEDEMKLIKOV</b><br><small>Uplatni ho v obchode 🛒 → 🎟️ Kódy</small>')
}

function showSecretToast(html) {
  let t = document.getElementById('secretToast')
  if (!t) {
    t = document.createElement('div')
    t.id = 'secretToast'
    t.className = 'glass'
    document.body.appendChild(t)
  }
  t.innerHTML = html
  t.classList.add('show')
  clearTimeout(t._hide)
  t._hide = setTimeout(() => t.classList.remove('show'), 8000)
}
