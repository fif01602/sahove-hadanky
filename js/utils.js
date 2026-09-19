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

export function getTodayString() {
  const now = new Date()
  return now.toISOString().slice(0, 10)
}

export function getWeekStartString() {
  const now = new Date()
  const day = now.getDay()
  const diff = (day === 0 ? -6 : 1) - day
  const monday = new Date(now)
  monday.setDate(now.getDate() + diff)
  return monday.toISOString().slice(0, 10)
}
