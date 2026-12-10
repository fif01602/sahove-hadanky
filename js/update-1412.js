// 🃏 Update 10. 12. 2026 (pôvodne plánovaný na 14. 12.) — Týždenný turnaj, Album kariet, Režim učiteľa.
// Všetko sa zapne samo v čase vydania. Lokálny náhľad pred vydaním: ?update=1 (vypnutie ?update=0).

export const UPDATE_1412_RELEASE = '2026-12-10T20:30:00' // miestny čas

export function isUpdate1412Released() {
  const local = location.hostname === 'localhost' || location.hostname === '127.0.0.1'
  if (local) {
    const p = new URLSearchParams(location.search).get('update')
    if (p === '1') localStorage.setItem('update1412Preview', '1')
    if (p === '0') localStorage.removeItem('update1412Preview')
  }
  return Date.now() >= new Date(UPDATE_1412_RELEASE).getTime() ||
    (local && localStorage.getItem('update1412Preview') === '1')
}

// Zavolá cb hneď, ak je update vydaný, inak v okamihu vydania (aj keď je stránka otvorená).
export function onUpdate1412Release(cb) {
  if (isUpdate1412Released()) return cb()
  const t = setInterval(() => { if (isUpdate1412Released()) { clearInterval(t); cb() } }, 30000)
}
