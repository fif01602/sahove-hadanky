// 🚀 VYDÁVANIE UPDATOV CEZ ŠŤASTNÚ HODINKU
// Update je na webe hotový, ale skrytý. Admin v admin paneli naplánuje šťastnú
// hodinku s finále a vyberie „🚀 Vydať update vo finále“ → do happy-hour.json sa
// zapíše releases: { <id>: <začiatok finále> }. Keď ten čas príde, update sa
// všetkým zapne a ostane zapnutý navždy (pamätá sa v localStorage aj offline).
//
// Nový update: pridaj ho do RELEASES a v kóde ho ukazuj cez isReleased(id)
// alebo onRelease(id, cb). Lokálne sa dá vyskúšať cez ?release=<id> (?release=0 vypne).

export const RELEASES = [
  { id: 'rok2026', name: '📊 Tvoj šachový rok 2026' },
  { id: 'koleso', name: '🎡 Koleso šťastia' },
  { id: 'maznacik', name: '🐾 Šachový maznáčik' },
  { id: 'zaloha', name: '💾 Záloha profilu' },
  { id: 'pozvi', name: '🤝 Pozvi kamaráta' },
  { id: 'appka', name: '📱 Hra ako appka' },
  { id: 'track', name: '🛤️ Denný track' },
]

const KEY_DONE = 'releasedUpdates'   // id updatov, ktoré už u hráča vyšli
const KEY_TIMES = 'releaseTimes'     // posledné známe časy vydania z happy-hour.json

let times = JSON.parse(localStorage.getItem(KEY_TIMES) || '{}')
const waiting = []                   // { id, cb } — čakajú na vydanie

const isLocal = () => location.hostname === 'localhost' || location.hostname === '127.0.0.1'

function preview(id) {
  if (!isLocal()) return false
  const p = new URLSearchParams(location.search).get('release')
  if (p === '0') localStorage.removeItem('releasePreview')
  else if (p) localStorage.setItem('releasePreview', p)
  return localStorage.getItem('releasePreview') === id
}

export const releaseName = id => (RELEASES.find(r => r.id === id) || { name: id }).name
export const releaseTime = id => times[id] ? new Date(times[id]).getTime() : null

export function isReleased(id) {
  const done = JSON.parse(localStorage.getItem(KEY_DONE) || '[]')
  if (done.includes(id)) return true
  const t = releaseTime(id)
  if (t && Date.now() >= t) {
    localStorage.setItem(KEY_DONE, JSON.stringify(done.concat(id)))
    return true
  }
  return preview(id)
}

// Volá happy-hour.js po každom stiahnutí happy-hour.json
export function setReleaseTimes(map) {
  if (!map || typeof map !== 'object') return
  times = map
  localStorage.setItem(KEY_TIMES, JSON.stringify(times))
  check()
}

// Zavolá cb, keď update vyjde (hneď, ak už vyšiel).
export function onRelease(id, cb) {
  if (isReleased(id)) { cb(); return }
  waiting.push({ id, cb })
}

function check() {
  for (let i = waiting.length - 1; i >= 0; i--) {
    if (isReleased(waiting[i].id)) { const w = waiting.splice(i, 1)[0]; w.cb() }
  }
}

setInterval(check, 1000)
