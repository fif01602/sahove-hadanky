// 📱 HRA AKO APPKA — inštalácia na plochu (PWA: manifest.json + sw.js).
//  • Service worker sa zapne pre všetkých hneď (prehliadač sám ponúkne „Inštalovať“).
//  • Tlačidlo „📱 Hra ako appka“ a odmena vychádzajú cez šťastnú hodinku (releases.js, id 'appka').
//  • Android/PC: tlačidlo otvorí systémovú inštaláciu. iPhone: ukáže návod (Apple inak nedovolí).
//  • Prvé spustenie z plochy = odmena 💎 10 + ikona 📱 Appkár (raz, localStorage 'appReward').

import { onRelease, isReleased } from './releases.js'
import { grantReward } from './promo.js'
import { itemById } from './shop.js'
import { showAchievementPopup } from './popup.js'
import { soundAchievement } from './audio.js'
import { launchConfetti } from './confetti.js'

const ID = 'appka'
const REWARD = { diamonds: 10, items: ['icon_app_phone'] }

const $ = id => document.getElementById(id)
const isLocal = () => location.hostname === 'localhost' || location.hostname === '127.0.0.1'
const isApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

let prompt = null // udalosť beforeinstallprompt (Chrome/Edge), kým ju nepoužijeme
let message = ''

function html() {
  const how = isIos()
    ? `<ol class="in-steps">
        <li>Otvor hru v <b>Safari</b>.</li>
        <li>Ťukni na <b>Zdieľať</b> <span class="in-k">⬆️</span> dole na obrazovke.</li>
        <li>Vyber <b>Pridať na plochu</b> <span class="in-k">➕</span> a potvrď <b>Pridať</b>.</li>
      </ol>`
    : prompt
      ? `<button class="mx-primary in-go" data-in="install">📲 Nainštalovať</button>`
      : `<ol class="in-steps">
          <li><b>Android (Chrome):</b> menu <span class="in-k">⋮</span> vpravo hore → <b>Inštalovať aplikáciu</b> (alebo <b>Pridať na plochu</b>).</li>
          <li><b>Počítač (Chrome/Edge):</b> ikona <span class="in-k">⊕</span> vpravo v adresnom riadku → <b>Inštalovať</b>.</li>
        </ol>`
  const got = localStorage.getItem('appReward')
  return `
    <div class="in-head"><h2>📱 Hra ako appka</h2><button class="in-close" data-in="close" title="Zavrieť">✕</button></div>
    <div class="in-icon"><img src="img/app/icon-192.png" alt=""></div>
    <p class="in-intro">Pridaj si Šachové úlohy na plochu — otvoríš ich jedným ťuknutím, bez lišty prehliadača, ako normálnu appku.</p>
    ${how}
    ${message ? `<div class="in-msg">${message}</div>` : ''}
    <div class="in-reward ${got ? 'on' : ''}">${got
      ? '✅ Odmenu za appku už máš.'
      : `🎁 Keď hru prvýkrát otvoríš z plochy, dostaneš <b>💎 ${REWARD.diamonds}</b> a ikonu <b>📱 ${(itemById(REWARD.items[0]) || {}).name || ''}</b>!`}</div>`
}

function render() {
  const el = $('installModal')
  if (el && el.classList.contains('open')) el.innerHTML = html()
  updateButton()
}

function updateButton() {
  const b = $('installBtn')
  if (b) b.style.display = isReleased(ID) && !isApp() ? '' : 'none'
}

export function openInstall() {
  if (!isReleased(ID)) return
  ;['gamesMenuPanel', 'gamesMenuBackdrop'].forEach(id => { const n = $(id); if (n) n.classList.remove('open') })
  message = ''
  $('installModal').classList.add('open')
  $('installBackdrop').classList.add('open')
  render()
}

export function closeInstall() {
  $('installModal').classList.remove('open')
  $('installBackdrop').classList.remove('open')
}

function reward() {
  if (!isApp() || localStorage.getItem('appReward')) return
  localStorage.setItem('appReward', '1')
  const got = grantReward(REWARD, id => (itemById(id) || { name: id }).name)
  soundAchievement()
  launchConfetti()
  showAchievementPopup({ title: '📱 Vitaj v appke!', label: '📱 Hru máš na ploche', desc: got.join(' · ') })
}

export function initInstall() {
  if ('serviceWorker' in navigator && !isLocal()) navigator.serviceWorker.register('sw.js').catch(() => {})
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; render() })
  window.addEventListener('appinstalled', () => { prompt = null; message = '🎉 Nainštalované! Otvor hru z plochy a vyzdvihni si odmenu.'; render() })
  const modal = $('installModal')
  modal.addEventListener('click', async e => {
    const b = e.target.closest('[data-in]')
    if (!b) return
    if (b.dataset.in === 'close') return closeInstall()
    if (b.dataset.in === 'install' && prompt) {
      const p = prompt
      prompt = null
      p.prompt()
      const { outcome } = await p.userChoice
      message = outcome === 'accepted' ? '🎉 Nainštalované! Otvor hru z plochy a vyzdvihni si odmenu.' : 'Nevadí, môžeš to skúsiť kedykoľvek.'
      render()
    }
  })
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modal.classList.contains('open')) closeInstall()
  })
  updateButton()
  onRelease(ID, () => { updateButton(); setTimeout(reward, 2000) })
}
