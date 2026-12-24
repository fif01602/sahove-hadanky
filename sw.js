// 📱 SERVICE WORKER — aby sa hra dala nainštalovať ako appka a fungovala aj bez internetu.
// Vždy najprv skúsi internet (nová verzia hneď po pushnutí); keď internet nie je,
// vezme poslednú uloženú kópiu. Cudzie adresy (Firebase, jQuery…) nerieši.
const CACHE = 'sachove-ulohy-v1'

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))

self.addEventListener('fetch', e => {
  const req = e.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== location.origin) return
  const page = req.mode === 'navigate'
  // stránka sa ukladá bez ?… (pozvánky, duely); iné súbory s ?… (napr. happy-hour.json?t=) sa neukladajú
  const key = page ? url.origin + url.pathname : req
  const keep = page || (!url.search && req.cache !== 'no-store')
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok && keep) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key, copy)) }
        return res
      })
      .catch(() => caches.match(key).then(r => r || Response.error()))
  )
})
