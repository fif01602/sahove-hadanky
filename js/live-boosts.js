// ⚡ ŽIVÉ BOOSTY — admin ich spustí kedykoľvek (karta Boosty), aj bez šťastnej hodinky.
//   { id, bonus, mult, start, end } — bonus je z BONUSES v happy-hour.js
// S hodinkou sa nenásobia, platí vyšší násobič (happyMult).

import { BONUSES } from './happy-hour.js'

export const BOOST_MULTS = [1.5, 2, 3, 5, 10]
export const boostLabel = b => BONUSES[b.bonus].label(String(b.mult).replace('.', ',')) // 1,5×
export const BOOST_KINDS = ['coins', 'event', 'cards', 'diamonds', 'sale', 'track']

let boosts = []
const msOf = t => new Date(t).getTime()
const running = () => {
  const now = Date.now()
  return boosts.filter(b => now >= msOf(b.start) && now < msOf(b.end))
}

export function setBoosts(list) {
  boosts = list.filter(b => b && BOOST_KINDS.includes(b.bonus) && BOOST_MULTS.includes(b.mult))
  render()
}

export const liveBoost = bonus => Math.max(1, ...running().filter(b => b.bonus === bonus).map(b => b.mult))

function fmtLeft(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60)
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0')
}

let shape = ''
function render() {
  const el = document.getElementById('liveBoosts')
  if (!el) return
  const list = running()
  el.hidden = !list.length
  const key = list.map(b => b.id).join()
  if (key !== shape) {
    shape = key
    el.innerHTML = list.map(b => `<span class="lbo"><b>⚡ ${BONUSES[b.bonus].icon} ${boostLabel(b)}</b><i></i></span>`).join('')
  }
  list.forEach((b, i) => { el.children[i].lastElementChild.textContent = b.inf ? '♾️' : fmtLeft(msOf(b.end) - Date.now()) })
}

setInterval(render, 1000)
