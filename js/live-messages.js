// 💬 SPRÁVY OD ADMINA — pošle ich z admin panela (karta Správy), hráčom sa ukážu hneď.
// Jedna správa: { id, text, at, pin }
//   obyčajná → pásik hore na obrazovke: 10 s, potom ďalšia; každá len raz;
//              dostanú ju aj tí, čo otvoria appku do hodiny od odoslania
//   pin      → 📌 svieti pod hlavičkou, kým ju admin nezruší
// Dáta posiela happy-hour.js (setMessages) po každej zmene vo Firebase.

const SHOW_MS = 10 * 1000
export const FRESH_MS = 60 * 60 * 1000
const KEY = 'liveMsgSeen'

let list = []
let showing = null // { id, until }

const $ = id => document.getElementById(id)
const seen = () => JSON.parse(localStorage.getItem(KEY) || '[]')

export function setMessages(messages) {
  list = messages.filter(m => m && m.id && m.text)
  tick()
}

function tick() {
  const bar = $('liveMsg'), pinBox = $('livePin')
  if (!bar || !pinBox) return
  const now = Date.now()

  const pins = list.filter(m => m.pin).map(m => '📌 ' + String(m.text).slice(0, 200)).join('\n')
  if (pinBox.textContent !== pins) pinBox.textContent = pins
  pinBox.hidden = !pins

  // zrušená správa zmizne hneď, inak po 10 s
  if (showing && (now >= showing.until || !list.some(m => m.id === showing.id))) {
    showing = null
    bar.hidden = true
  }
  if (showing || document.hidden) return // na skrytej karte by ju hráč nevidel → počká
  const done = seen()
  const next = list.filter(m => !m.pin && !done.includes(m.id) && Math.abs(now - new Date(m.at).getTime()) < FRESH_MS)
    .sort((a, b) => new Date(a.at) - new Date(b.at))[0]
  if (!next) return
  localStorage.setItem(KEY, JSON.stringify(done.concat(next.id).slice(-50)))
  showing = { id: next.id, until: now + SHOW_MS }
  bar.querySelector('span').textContent = String(next.text).slice(0, 200)
  bar.hidden = false
}

setInterval(tick, 500)
