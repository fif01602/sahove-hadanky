// 🎓 MASTERY PASS — malý pass v Exploring Masters. Úroveň = počet 🎓 mastery bodov
// (1 bod za majstra, v ktorého partiách máš aspoň 25 ⭐ — viď checkMastery v masters.js).
// Odmeny sa pripíšu automaticky hneď po získaní bodu. Ďalšie úrovne pribúdajú
// s ďalšími majstrami (MASTERY_REWARDS treba rozšíriť, keď pribudne majster).

import { state, saveAll } from './state.js'
import { addCoins, addDiamonds } from './coins.js'
import { itemById, renderProfile } from './shop.js'
import { addHints } from './hints.js'

// posledná úroveň passu (= počet majstrov)
const LAST_LEVEL = 107

export const MASTERY_REWARDS = [
  { coins: 50, diamonds: 5 },
  { items: ['icon_mastery_knight'] },
  { diamonds: 15, items: ['frame_mastery'] },
  { coins: 100, diamonds: 10, hints: 5 },
  { diamonds: 25, items: ['icon_mastery_crown'] },
  { coins: 150, diamonds: 15 },
  { items: ['name_mastery'] },
  { coins: 200, diamonds: 20, hints: 10 },
  { diamonds: 50, items: ['icon_mastery_temple'] },
  ...extraLevels(),
]

// Úrovne 10 – 107 (pre ďalších majstrov): mince a diamanty, každá 5. úroveň exkluzívna vec,
// posledná úroveň = ikona Legenda + 100 💎
function extraLevels() {
  const special = { 10: ['board_mastery'], 15: ['pieces_mastery'], 20: ['effect_crowns'], 25: ['name_legend'], [LAST_LEVEL]: ['icon_legend'] }
  const out = []
  for (let lvl = 10; lvl <= LAST_LEVEL; lvl++) {
    if (special[lvl]) out.push({ diamonds: lvl === LAST_LEVEL ? 100 : 20, items: special[lvl] })
    else if (lvl % 5 === 0) out.push({ diamonds: 30 })
    else if (lvl % 2) out.push({ diamonds: 10 + Math.floor(lvl / 4) })
    else out.push({ coins: 150 + lvl * 10, ...(lvl % 4 === 2 ? { hints: 5 } : {}) }) // 💡 každá 4. párna úroveň
  }
  return out
}

export function rewardLabel(r) {
  const parts = []
  if (r.coins) parts.push(r.coins + ' 🪙')
  if (r.diamonds) parts.push(r.diamonds + ' 💎')
  if (r.hints) parts.push(r.hints + ' 💡')
  ;(r.items || []).forEach(id => {
    const it = itemById(id)
    const kind = { frame: '🖼 rámik', name: '✒️ štýl mena', board: '🏁 šachovnica', pieces: '♟ figúrky', effect: '🎉 efekt' }[it.type] || it.value
    parts.push(kind + ' „' + it.name + '“')
  })
  return parts.join(' + ')
}

// Pripíše odmeny všetkých dosiahnutých a ešte nepripísaných úrovní; vráti ich popisy
export function claimMasteryRewards() {
  const level = Math.min(state.masteryClaimed.length, MASTERY_REWARDS.length)
  const got = []
  while (state.masteryRewardsClaimed < level) {
    const r = MASTERY_REWARDS[state.masteryRewardsClaimed]
    state.masteryRewardsClaimed++
    if (r.coins) addCoins(r.coins)
    if (r.diamonds) addDiamonds(r.diamonds)
    if (r.hints) addHints(r.hints)
    ;(r.items || []).forEach(id => { if (!state.ownedItems.includes(id)) state.ownedItems.push(id) })
    got.push(rewardLabel(r))
  }
  if (got.length) {
    saveAll()
    renderProfile()
  }
  return got
}

export function masteryPassHtml(mastersCount) {
  const points = state.masteryClaimed.length
  const rows = MASTERY_REWARDS.map((r, i) => {
    const lvl = i + 1
    const reached = points >= lvl
    const exists = lvl <= mastersCount
    return `
      <div class="mp-row ${reached ? 'reached' : ''} ${!reached && points + 1 === lvl ? 'next' : ''}">
        <span class="mp-lvl">🎓 ${lvl}</span>
        <span class="mp-reward">${rewardLabel(r)}</span>
        <span class="mp-state">${reached ? '✅' : exists ? '🔒' : '⏳'}</span>
      </div>`
  }).join('')
  return `
    <p class="ms-intro">Za každého majstra, v ktorého partiách získaš aspoň <b>25 ⭐</b>, dostaneš <b>🎓 mastery bod</b>.
      Každý bod odomkne ďalšiu úroveň passu — odmena sa pripíše hneď. Predmety z passu sa nedajú kúpiť v obchode.</p>
    <div class="ms-total ms-mastery-total">🎓 Mastery body: ${points}</div>
    <div class="mp-rows">${rows}</div>
    <p class="ms-soon">⏳ = úroveň sa odomkne, keď pribudne ďalší majster</p>`
}
