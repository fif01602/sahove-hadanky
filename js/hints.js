// 💡 NÁPOVEDY — 1 nápoveda za deň je zadarmo, ďalšie sa berú zo zásoby 💡.
// Zásoba: balíčky v obchode (mince/diamanty), v eventových obchodoch, odmeny
// v dennom tracku a v Mastery passe (grantReward pozná { hints }).
// Každý hráč raz dostane 5 nápovied na začiatok.
// localStorage 'hints': { n, freeDay, starter }

import { getTodayString } from './utils.js'

export const STARTER = 5
export const EVENT_PACK = 5 // balíček v eventových obchodoch
// balíčky v hlavnom obchode
export const HINT_PACKS = [
  { id: 'hp5',  n: 5,  price: 20,  currency: 'coins',    name: 'Malý balíček' },
  { id: 'hp15', n: 15, price: 50,  currency: 'coins',    name: 'Stredný balíček' },
  { id: 'hp40', n: 40, price: 120, currency: 'coins',    name: 'Veľký balíček' },
  { id: 'hp25', n: 25, price: 10,  currency: 'diamonds', name: 'Diamantový balíček' },
]

function load() {
  const v = JSON.parse(localStorage.getItem('hints') || '{}')
  if (!v.starter) { v.n = (v.n || 0) + STARTER; v.starter = 1; localStorage.setItem('hints', JSON.stringify(v)) }
  return { n: 0, freeDay: '', ...v }
}
const save = v => localStorage.setItem('hints', JSON.stringify(v))

export const hintsLeft = () => load().n
export const freeHintToday = () => load().freeDay !== getTodayString()

export function addHints(n) {
  n = Math.max(0, parseInt(n, 10) || 0)
  if (!n) return
  const v = load()
  v.n += n
  save(v)
  window.dispatchEvent(new Event('hintschange'))
}

// Minie nápovedu: 'free' (dnešná zadarmo), 'pack' (zo zásoby) alebo false (žiadna nie je).
export function takeHint() {
  const v = load()
  if (v.freeDay !== getTodayString()) { v.freeDay = getTodayString(); save(v); return 'free' }
  if (v.n <= 0) return false
  v.n--
  save(v)
  window.dispatchEvent(new Event('hintschange'))
  return 'pack'
}

// Karta „💡 Balíček nápovied“ do eventových obchodov.
// attr = data-atribút modulu (napr. 'data-event="hints"'), icon = mena eventu.
export function eventPackHtml({ attr, icon, price, balance, pending, cls = '' }) {
  const btn = balance < price ? `<button class="shop-btn locked" disabled>${icon} ${price}</button>`
    : pending ? `<button class="shop-btn confirm" ${attr}>Kúpiť za ${price} ${icon}?</button>`
    : `<button class="shop-btn price ${cls}" ${attr}>${icon} ${price}</button>`
  return `<div class="hp-card">
      <span class="hp-ic">💡</span>
      <span class="hp-txt"><b>Balíček ${EVENT_PACK} nápovied</b><br><small>Máš ${hintsLeft()} 💡 · každý deň je 1 nápoveda zadarmo</small></span>
      ${btn}
    </div>`
}
