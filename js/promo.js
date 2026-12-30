// 🎟️ PROMO KÓDY — karta „Kódy“ v obchode. Hráč zadá kód a dostane odmenu.
// Server nemáme, preto sú kódy v appke uložené len ako SHA-256 hash (veľké
// písmená, bez medzier) — zo zdrojového kódu sa nedajú prečítať.
// Každý kód sa dá na jednom zariadení uplatniť len raz (state.redeemedCodes).
//
// Najjednoduchšie: admin panel → karta Kódy (naživo cez Firebase, bez pushu).
// Stály kód priamo v appke: hash vyrobí  python promo_hash.py KÓD  (v koreni repozitára)
// a do PROMO_CODES pridáš riadok s odmenou a platnosťou.

import { state, saveAll } from './state.js'
import { addCoins, addDiamonds } from './coins.js'
import { MAX_FREEZERS } from './day-streak.js'
import { addHints } from './hints.js'
import { findHappyCode, getLiveCodes } from './happy-hour.js'

// reward: { coins, diamonds, items: [id…], freezers }
// from / until: miestny čas (ISO); bez nich platí stále
const PROMO_CODES = [
  // TEST — kód na skúšanie, platí len na localhoste
  { hash: '94ee059335e587e501cc4bf90613e0814f00a7b08bc7c648fd865a2af6a22cc2', reward: { coins: 1 }, localOnly: true },
  // YouTube kanál — kód pre odberateľov (pridaný 10. 12. 2026), platí stále
  { hash: '61b55a08f9ea1690ac4d3c23c71a5b419841e6e32f7137518628895636f16a0a', reward: { diamonds: 25 } },
  // Meninový kód (pridaný 12. 12. 2026) — platí len 12. 12. 2026
  { hash: 'f3d07af42d2b8bed434bf0a8d0cce103d6445451515f96424d7fb349e8781114', reward: { diamonds: 25 }, until: '2026-12-12T23:59:59' },
  // 🔍 skryté kódy v appke (secrets.js) — za všetky je achievement „Detektív kódov“
  { hash: 'afbf353692c7b4f2962d320e9fef30479c932b1cfb6877c71fd5a4e4b66d2225', reward: { diamonds: 5 }, secret: true }, // spodok Menu
  { hash: '07d78d33f4125e1f0c53f9ef72fc45488f90d9740c318cd60ad7c1eaa340a73f', reward: { diamonds: 5 }, secret: true }, // 7 klikov
  { hash: '565d0aa027adaeb2731e3b18729a14f67eb069068cb151241a8f0d27e51b3cde', reward: { diamonds: 5 }, secret: true }, // obchod → Zmrazovače
  { hash: 'f2380067ba482466aed1d6c95dd0190abef045967c9b0b3bced9019af0093781', reward: { diamonds: 5 }, secret: true }, // kalendár
]

export const SECRET_HASHES = PROMO_CODES.filter(c => c.secret).map(c => c.hash)

export const isBuiltInCode = hash => PROMO_CODES.some(c => c.hash === hash)

// Kód vytvorený v admin paneli: { hash, reward: { coins, diamonds, freezers, items }, until }
function liveCode(hash) {
  const c = getLiveCodes().find(x => x && x.hash === hash)
  if (!c) return null
  return { hash, until: c.until, reward: c.reward || {} }
}

export const normalizeCode = s => (s || '').toUpperCase().replace(/[\s-]/g, '')

export async function sha256(text) {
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
    || liveCode(hash)
  if (!entry) return redeemHappyCode(code, itemName)
  const now = Date.now()
  if (entry.from && now < new Date(entry.from).getTime()) return { ok: false, html: '⏳ Tento kód ešte neplatí. Skús to neskôr!' }
  if (entry.until && now > new Date(entry.until).getTime()) return { ok: false, html: '⌛ Platnosť tohto kódu už skončila.' }
  if (state.redeemedCodes.includes(hash)) return { ok: false, html: '✔ Tento kód si už použil.' }

  const got = grantReward(entry.reward, itemName)
  state.redeemedCodes.push(hash)
  saveAll()
  return { ok: true, html: `🎉 Kód uplatnený! Získavaš: <b>${got.join(' · ') || 'nič nové (všetko už máš)'}</b>` }
}

// Pripíše odmenu a vráti zoznam textov, čo hráč dostal (používajú aj živé questy).
export function grantReward(reward, itemName) {
  const n = v => Math.max(0, Math.min(100000, parseInt(v, 10) || 0))
  const r = { coins: n((reward || {}).coins), diamonds: n((reward || {}).diamonds), freezers: n((reward || {}).freezers), hints: n((reward || {}).hints), items: (reward || {}).items }
  const got = []
  if (r.coins) { addCoins(r.coins); got.push(`🪙 ${r.coins}`) }
  if (r.diamonds) { addDiamonds(r.diamonds, true); got.push(`💎 ${r.diamonds}`) }
  if (r.freezers) {
    const add = Math.min(r.freezers, MAX_FREEZERS - state.streakFreezers)
    if (add > 0) { state.streakFreezers += add; got.push(`❄️ ${add}`) }
  }
  if (r.hints) { addHints(r.hints); got.push(`💡 ${r.hints}`) }
  for (const id of r.items || []) {
    if (!state.ownedItems.includes(id)) { state.ownedItems.push(id); got.push(`🎁 ${itemName(id)}`) }
  }
  saveAll()
  return got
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

// 🎉 Kód zo šťastnej hodinky (happy-hour.json) — platí len kým hodinka beží, dá limitovanú vec.
function redeemHappyCode(code, itemName) {
  const hh = findHappyCode(code)
  if (!hh) return { ok: false, html: '❌ Taký kód neexistuje. Skontroluj, či si ho napísal správne.' }
  if (hh.locked) return { ok: false, html: '🔒 Tento kód začne platiť, až keď všetci spolu porazíte bossa!' }
  if (hh.notYet) return { ok: false, html: '⏳ Tento kód ešte neplatí — počkaj na šťastnú hodinku!' }
  if (hh.expired) return { ok: false, html: '⌛ Šťastná hodinka už skončila — tento kód už neplatí.' }
  const key = 'hh:' + code
  if (state.redeemedCodes.includes(key)) return { ok: false, html: '✔ Tento kód si už použil.' }
  const got = []
  if (hh.item && !state.ownedItems.includes(hh.item)) { state.ownedItems.push(hh.item); got.push(`🎁 ${itemName(hh.item)}`) }
  state.redeemedCodes.push(key)
  saveAll()
  return { ok: true, html: `🎉 Kód zo šťastnej hodinky! Získavaš: <b>${got.join(' · ') || 'nič nové (túto vec už máš)'}</b>` }
}
