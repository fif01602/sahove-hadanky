// 🎟️ PROMO KÓDY — karta „Kódy“ v obchode. Hráč zadá kód a dostane odmenu.
// Server nemáme, preto sú kódy v appke uložené len ako SHA-256 hash (veľké
// písmená, bez medzier) — zo zdrojového kódu sa nedajú prečítať.
// Každý kód sa dá na jednom zariadení uplatniť len raz (state.redeemedCodes).
//
// Nový kód: hash vyrobí  python promo_hash.py KÓD  (v koreni repozitára)
// a do PROMO_CODES pridáš riadok s odmenou a platnosťou.

import { state, saveAll } from './state.js'
import { addCoins, addDiamonds } from './coins.js'
import { MAX_FREEZERS } from './day-streak.js'

// reward: { coins, diamonds, items: [id…], freezers }
// from / until: miestny čas (ISO); bez nich platí stále
const PROMO_CODES = [
  // TEST — kód na skúšanie, platí len na localhoste
  { hash: '94ee059335e587e501cc4bf90613e0814f00a7b08bc7c648fd865a2af6a22cc2', reward: { coins: 1 }, localOnly: true },
  // YouTube kanál — kód pre odberateľov (pridaný 10. 12. 2026), platí stále
  { hash: '61b55a08f9ea1690ac4d3c23c71a5b419841e6e32f7137518628895636f16a0a', reward: { diamonds: 25 } },
]

export const normalizeCode = s => (s || '').toUpperCase().replace(/[\s-]/g, '')

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('')
}

const isLocal = () => location.hostname === 'localhost' || location.hostname === '127.0.0.1'

// Vráti { ok, html } — text pre hlášku v obchode.
export async function redeemCode(raw, itemName) {
  const code = normalizeCode(raw)
  if (!code) return { ok: false, html: '✏️ Najprv napíš kód.' }
  if (!crypto.subtle) return { ok: false, html: '❌ Kódy v tomto prehliadači nefungujú.' }
  const hash = await sha256(code)
  const entry = PROMO_CODES.find(c => c.hash === hash && (!c.localOnly || isLocal()))
  if (!entry) return { ok: false, html: '❌ Taký kód neexistuje. Skontroluj, či si ho napísal správne.' }
  const now = Date.now()
  if (entry.from && now < new Date(entry.from).getTime()) return { ok: false, html: '⏳ Tento kód ešte neplatí. Skús to neskôr!' }
  if (entry.until && now > new Date(entry.until).getTime()) return { ok: false, html: '⌛ Platnosť tohto kódu už skončila.' }
  if (state.redeemedCodes.includes(hash)) return { ok: false, html: '✔ Tento kód si už použil.' }

  const r = entry.reward
  const got = []
  if (r.coins) { addCoins(r.coins); got.push(`🪙 ${r.coins}`) }
  if (r.diamonds) { addDiamonds(r.diamonds); got.push(`💎 ${r.diamonds}`) }
  if (r.freezers) {
    const add = Math.min(r.freezers, MAX_FREEZERS - state.streakFreezers)
    if (add > 0) { state.streakFreezers += add; got.push(`❄️ ${add}`) }
  }
  for (const id of r.items || []) {
    if (!state.ownedItems.includes(id)) { state.ownedItems.push(id); got.push(`🎁 ${itemName(id)}`) }
  }
  state.redeemedCodes.push(hash)
  saveAll()
  return { ok: true, html: `🎉 Kód uplatnený! Získavaš: <b>${got.join(' · ') || 'nič nové (všetko už máš)'}</b>` }
}

export function promoTabHtml() {
  return `
    <div class="promo-card">
      <div class="promo-icon">🎟️</div>
      <p class="freezer-text">Máš promo kód? Napíš ho sem a získaj odmenu.
        Na veľkosti písmen ani medzerách nezáleží. Kódy hľadaj pri nových updatoch a eventoch.</p>
      <div class="promo-row">
        <input id="promoInput" type="text" maxlength="24" placeholder="NAPR. SACH2026" autocomplete="off" spellcheck="false">
        <button class="shop-btn price coins" data-shop="redeem">Uplatniť</button>
      </div>
      <button class="shop-btn promo-paste" data-shop="paste">📋 Vložiť zo schránky a uplatniť</button>
      <p class="freezer-text">Použité kódy: ${state.redeemedCodes.length}</p>
    </div>`
}
