// SÚPERI — rebríček 8 počítačových súperov v hre proti počítaču.
// Každý súper má meno, avatar, silu (hĺbka + čas) a štýl hry, ktorý posúva
// výber ťahu v ai-worker.js (útočník miluje šachy a brania, pozičný hráč
// rozvíja a rošuje…). Ďalší súper sa odomkne výhrou nad predošlým.
// Prvá výhra nad súperom = mince + diamanty; ďalšie výhry = bežná odmena.

import { state, saveAll } from './state.js'
import { addCoins, addDiamonds } from './coins.js'
import { classTrack } from './class-challenge.js'

export const RIVALS_RELEASE = '2026-12-12T20:00:00' // miestny čas
export const RIVAL_ICON = 'icon_rivals_hunter'      // exkluzívna ikona za všetkých súperov

// random = šanca na úplne náhodný ťah, eps = tolerancia „rovnako dobrých“ ťahov (centipešiaky)
export const RIVALS = [
  { id: 'pepko', avatar: '🐣', name: 'Pepko', role: 'Začiatočník', depth: 1, time: 600, random: 0.45, eps: 60, style: null,
    desc: 'Práve sa naučil, ako skáče jazdec. Občas zabudne, že figúry treba aj brániť.',
    hi: 'Ahoj! Ja som Pepko. Budeš na mňa dobrý?', win: 'Juchú, vyhral som! Ani neviem ako…', lose: 'Ach jaj… Nabudúce ťa porazím!',
    coins: 20, diamonds: 1 },
  { id: 'marta', avatar: '🐢', name: 'Teta Marta', role: 'Opatrná hráčka', depth: 1, time: 800, random: 0.2, eps: 30, style: 'defensive',
    desc: 'Hrá pomaly a opatrne. Najradšej rošuje a figúry nemení.',
    hi: 'Pomaly, zlatko, pomaly. Šach nie je preteky.', win: 'Vidíš? Trpezlivosť ruže prináša.', lose: 'No toto… Tak to si zaslúžiš koláčik.',
    coins: 30, diamonds: 2 },
  { id: 'fero', avatar: '🦊', name: 'Lišiak Fero', role: 'Útočník', depth: 2, time: 1200, random: 0.12, eps: 25, style: 'aggressive',
    desc: 'Miluje šachy a brania. Keď môže niečo zobrať, zoberie to.',
    hi: 'Hehe, dúfam, že máš kráľa dobre schovaného!', win: 'Šach, šach a mat! Lišiak vždy vyhrá.', lose: 'Prekabátil si lišiaka? To sa len tak nevidí!',
    coins: 50, diamonds: 3 },
  { id: 'jozef', avatar: '🧙', name: 'Dedo Jozef', role: 'Pozičný hráč', depth: 2, time: 1500, random: 0.06, eps: 20, style: 'positional',
    desc: 'Hrá šach šesťdesiat rokov. Rozvíja figúry, rošuje a čaká na tvoju chybu.',
    hi: 'Za mojich čias sa najprv rozvíjali figúry. Uvidíme, čo ty.', win: 'Skúsenosť, chlapče. Tá sa nedá kúpiť.', lose: 'Výborne! Pripomínaš mi mňa za mlada.',
    coins: 70, diamonds: 5 },
  { id: 'viktor', avatar: '🐺', name: 'Vlk Viktor', role: 'Lovec kráľov', depth: 2, time: 1800, random: 0.02, eps: 10, style: 'aggressive',
    desc: 'Ide rovno po tvojom kráľovi a chyby neodpúšťa.',
    hi: 'Cítim tvojho kráľa… Je blízko.', win: 'Lov sa skončil. Kráľ je môj.', lose: 'Grrr… Tentoraz si utiekol.',
    coins: 100, diamonds: 7 },
  { id: 'ema', avatar: '🎓', name: 'Profesorka Ema', role: 'Majsterka', depth: 3, time: 2500, random: 0.01, eps: 10, style: 'positional',
    desc: 'Učí šach na univerzite. Vidí o tri ťahy dopredu.',
    hi: 'Dnes máme skúšku. Ukáž, čo vieš.', win: 'Bohužiaľ, neprešiel si. Príď na opravný termín.', lose: 'Výborne, za jedna! Skúšku máš za sebou.',
    coins: 150, diamonds: 10 },
  { id: 'robo', avatar: '🤖', name: 'Robo X', role: 'Stroj', depth: 3, time: 3200, random: 0, eps: 5, style: null,
    desc: 'Žiadne emócie, žiadne chyby. Len výpočty.',
    hi: 'SPÚŠŤAM PROGRAM ŠACH.EXE…', win: 'VÝSLEDOK: VÝHRA. PRAVDEPODOBNOSŤ BOLA 97 %.', lose: 'CHYBA… CHYBA… TO NEBOLO V PLÁNE.',
    coins: 200, diamonds: 15 },
  { id: 'kral', avatar: '👑', name: 'Veľmajster Kráľ', role: 'Finálny súper', depth: 4, time: 4500, random: 0, eps: 5, style: 'positional',
    desc: 'Najsilnejší súper. Porazí ho len ten, kto hrá bez chyby.',
    hi: 'Prešiel si všetkými. Teraz si zahráš proti mne.', win: 'Dobrá hra. Ale korunu si zatiaľ nechám.', lose: 'Neuveriteľné… Si nový kráľ súperov!',
    coins: 300, diamonds: 25 },
]

// ---------- vydanie ----------

export function isRivalsReleased() {
  const local = location.hostname === 'localhost' || location.hostname === '127.0.0.1'
  if (local) {
    const p = new URLSearchParams(location.search).get('superi')
    if (p === '1') localStorage.setItem('rivalsPreview', '1')
    if (p === '0') localStorage.removeItem('rivalsPreview')
  }
  return Date.now() >= new Date(RIVALS_RELEASE).getTime() || localStorage.getItem('rivalsPreview') === '1'
}

// ---------- stav ----------

export const rivalWins = id => state.rivalsBeaten[id] || 0
export const beatenCount = () => RIVALS.filter(r => rivalWins(r.id) > 0).length
export const isUnlocked = i => i === 0 || rivalWins(RIVALS[i - 1].id) > 0

// Súper, proti ktorému sa práve hrá (null = voľná hra s obtiažnosťou).
export function activeRival() {
  if (!state.aiRivalMode || !isRivalsReleased()) return null
  const i = RIVALS.findIndex(r => r.id === state.aiRival)
  return i >= 0 && isUnlocked(i) ? RIVALS[i] : RIVALS[0]
}

export function rivalPersona(r) {
  return { random: r.random, eps: r.eps, style: r.style, time: r.time }
}

// Výsledok partie proti súperovi → odmena + hláška. result: 'win' | 'loss' | 'draw'
export function onRivalGameOver(r, result, repeatReward, reason) {
  const i = RIVALS.indexOf(r)
  if (result === 'win') {
    classTrack('rival_win') // 🏫 triedne výzvy
    const first = rivalWins(r.id) === 0
    state.rivalsBeaten[r.id] = rivalWins(r.id) + 1
    let reward
    if (first) {
      addCoins(r.coins)
      addDiamonds(r.diamonds)
      reward = `🎉 Prvá výhra! 🪙 +${r.coins} · 💎 +${r.diamonds}`
      const next = RIVALS[i + 1]
      if (next) reward += `<br>🔓 Odomkol sa súper <b>${next.avatar} ${next.name}</b>!`
      if (beatenCount() === RIVALS.length && !state.ownedItems.includes(RIVAL_ICON)) {
        state.ownedItems.push(RIVAL_ICON)
        reward += '<br>🏹 Porazil si všetkých súperov! Získavaš exkluzívnu ikonu <b>Lovec súperov</b>.'
      }
    } else {
      addDiamonds(repeatReward.win)
      reward = `💎 +${repeatReward.win}`
    }
    saveAll()
    return `🏆 Vyhral si! ${r.avatar} <i>„${r.lose}“</i><br>${reward}`
  }
  if (result === 'loss') return `${r.avatar} <i>„${r.win}“</i><br>Prehral si — skús to znova!`
  addDiamonds(repeatReward.draw)
  return `🤝 Remíza${reason ? ' (' + reason + ')' : ''}. ${r.avatar} <i>„Nabudúce to rozhodneme!“</i> 💎 +${repeatReward.draw}`
}

// ---------- UI (v paneli #aiRivals nad výberom farby) ----------

export function renderRivals() {
  const el = document.getElementById('aiRivals')
  const diff = document.getElementById('aiDiffBox')
  if (!el) return
  if (!isRivalsReleased()) {
    el.innerHTML = ''
    if (diff) diff.style.display = ''
    return
  }
  const rivalMode = !!state.aiRivalMode
  if (diff) diff.style.display = rivalMode ? 'none' : ''
  const tabs = `
    <div class="rv-tabs">
      <button class="diff-btn ${rivalMode ? 'active' : ''}" data-action="rivalMode" data-on="1">⚔️ Súperi <span class="rv-count">${beatenCount()}/${RIVALS.length}</span></button>
      <button class="diff-btn ${rivalMode ? '' : 'active'}" data-action="rivalMode" data-on="0">🎲 Voľná hra</button>
    </div>`
  if (!rivalMode) { el.innerHTML = tabs; return }

  const cur = activeRival()
  const cards = RIVALS.map((r, i) => {
    const open = isUnlocked(i)
    const cls = ['rv-card', r === cur ? 'active' : '', open ? '' : 'locked', rivalWins(r.id) ? 'beaten' : ''].join(' ')
    return `<button class="${cls}" ${open ? `data-action="rivalSelect" data-id="${r.id}"` : 'disabled'} title="${open ? r.name : 'Najprv poraz predošlého súpera'}">
      <span class="rv-avatar">${open ? r.avatar : '🔒'}</span>${rivalWins(r.id) ? '<span class="rv-check">✔</span>' : ''}
    </button>`
  }).join('')
  const wins = rivalWins(cur.id)
  el.innerHTML = tabs + `
    <div class="rv-cards">${cards}</div>
    <div class="rv-detail">
      <div class="rv-big">${cur.avatar}</div>
      <div class="rv-info">
        <div class="rv-name">${cur.name} <span class="rv-role">${cur.role}</span></div>
        <div class="rv-desc">${cur.desc}</div>
        <div class="rv-reward">${wins
          ? `✔ Porazený (${wins}×) · ďalšie výhry dávajú bežnú odmenu`
          : `Odmena za prvú výhru: 🪙 ${cur.coins} · 💎 ${cur.diamonds}`}</div>
      </div>
    </div>`
}
