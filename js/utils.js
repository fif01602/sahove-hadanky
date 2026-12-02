// Pomocné funkcie pre "denný seed" (rovnaké puzzle pre všetkých v daný deň)
// a formátovanie dátumov.

export function seededRandom(seed) {
  let s = seed
  return function () {
    s = (s * 1664525 + 1013904223) & 0xffffffff
    return (s >>> 0) / 0xffffffff
  }
}

export function getTodaySeed() {
  const now = new Date()
  return now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate()
}

// Dátum 'YYYY-MM-DD' podľa MIESTNEHO času — nový deň začína o polnoci
// u hráča (toISOString() by vracal UTC, teda u nás 1:00/2:00).
function toLocalDateString(d) {
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return d.getFullYear() + '-' + mm + '-' + dd
}

export function getTodayString() {
  return toLocalDateString(new Date())
}

export function getYesterdayString() {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return toLocalDateString(d)
}

export function getWeekStartString() {
  const now = new Date()
  const day = now.getDay()
  const diff = (day === 0 ? -6 : 1) - day
  const monday = new Date(now)
  monday.setDate(now.getDate() + diff)
  return toLocalDateString(monday)
}
