// STRÁNKA PROFILU — otvorí sa klikom na profil hore vľavo. Ukazuje štatistiky,
// achievementy, zbierku kozmetiky (klikom sa dá nasadiť) a vianočný stromček,
// ktorý tak ostane viditeľný aj po skončení eventu.

import { state, saveAll } from './state.js'
import { ACHIEVEMENTS, ACHIEVEMENT_LEVELS, renderAchievements, getTitles } from './achievements.js'
import { avatarHtml, nameHtml, titleHtml, getItemsOfType, isOwned, equipItem, openShop, renderProfile, RARITIES, piecesPreviewHtml } from './shop.js'
import { treeViewHtml, hasDecoratedTree } from './xmas-tree.js'
import { milestoneProfileHtml } from './rating-milestones.js'
import { PUZZLE_THEMES } from './puzzle-filters.js'

const MIN_THEME_ATTEMPTS = 3 // menej pokusov = málo dát na hodnotenie

const COLLECTIONS = [
  { type: 'icon',  label: '😀 Ikony',   key: 'equippedIcon' },
  { type: 'frame', label: '⭕ Rámčeky', key: 'equippedFrame' },
  { type: 'name',  label: '✨ Mená',    key: 'equippedNameStyle' },
  { type: 'pieces', label: '♟ Figúrky', key: 'equippedPieces' },
]
const RARITY_ORDER = Object.keys(RARITIES)

export function initProfile() {
  const modal = document.getElementById('profileModal')
  modal.addEventListener('click', e => {
    const el = e.target.closest('[data-profile]')
    if (!el) return
    const action = el.dataset.profile
    if (action === 'close') closeProfile()
    else if (action === 'shop') { closeProfile(); openShop() }
    else if (action === 'achievements') { closeProfile(); showAchievementsPanel() }
    else if (action === 'equip') { equipItem(el.dataset.id); renderProfilePage() }
    else if (action === 'title') {
      state.equippedTitle = el.dataset.id
      saveAll()
      renderProfile()
      renderProfilePage()
    }
  })
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modal.classList.contains('open')) closeProfile()
  })
}

export function openProfile() {
  document.getElementById('streakPanel').classList.remove('open')
  document.getElementById('traderPanel').classList.remove('open')
  document.getElementById('profileModal').classList.add('open')
  document.getElementById('profileBackdrop').classList.add('open')
  renderProfilePage()
}

export function closeProfile() {
  document.getElementById('profileModal').classList.remove('open')
  document.getElementById('profileBackdrop').classList.remove('open')
}

function showAchievementsPanel() {
  const panel = document.getElementById('achievementsPanel')
  panel.style.display = 'block'
  renderAchievements()
  panel.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function daysLabel(n) {
  if (n === 1) return '1 deň'
  if (n >= 2 && n <= 4) return n + ' dni'
  return n + ' dní'
}

function statHtml(icon, label, value, sub = '') {
  return `
    <div class="pf-stat">
      <span class="pf-stat-icon">${icon}</span>
      <span class="pf-stat-value">${value}</span>
      <span class="pf-stat-label">${label}</span>
      ${sub ? `<span class="pf-stat-sub">${sub}</span>` : ''}
    </div>`
}

function renderProfilePage() {
  const bestRating = Math.max(state.playerRating, ...state.ratingHistory)
  const hours = Math.floor(state.totalTime / 3600)
  const minutes = Math.round((state.totalTime % 3600) / 60)

  document.getElementById('profileModal').innerHTML = `
    <div class="pf-head">
      ${avatarHtml(state.equippedIcon, state.equippedFrame, 'lg')}
      <div class="pf-head-info">
        ${nameHtml(state.equippedNameStyle)}
        ${titleHtml()}
        <div class="pf-head-sub">🏆 ${state.playerRating} · 🔥 ${daysLabel(state.dayStreak)} · 🧩 ${state.solvedPuzzleIds.length} puzzle</div>
      </div>
      <button class="pf-close" data-profile="close" title="Zavrieť">✕</button>
    </div>

    <div class="pf-actions">
      <button data-profile="shop">🛒 Obchod a úprava profilu</button>
      <button data-action="openProfiles">👥 Prepnúť profil</button>
    </div>

    <h3 class="pf-section">📊 Štatistiky</h3>
    <div class="pf-stats">
      ${statHtml('🏆', 'Rating', state.playerRating, 'najvyšší ' + bestRating)}
      ${statHtml('🧩', 'Vyriešené puzzle', state.solvedPuzzleIds.length)}
      ${statHtml('🔥', 'Séria dní', daysLabel(state.dayStreak), 'najdlhšia ' + daysLabel(state.bestDayStreak))}
      ${statHtml('⚡', 'Najlepší streak', state.bestStreak, 'puzzle v rade')}
      ${statHtml('📅', 'Denná výzva', daysLabel(state.dailyStreak), 'v rade')}
      ${statHtml('⚡', 'Rush rekord', state.rushBestScore)}
      ${statHtml('🤖', 'Proti počítaču', state.aiWins + ' / ' + state.aiDraws + ' / ' + state.aiLosses, 'výhry / remízy / prehry')}
      ${statHtml('🎯', 'Splnené questy', state.questsCompletedTotal)}
      ${statHtml('⏱', 'Čas riešením', hours ? hours + ' h ' + minutes + ' min' : minutes + ' min')}
      ${statHtml('🪙', 'Zarobené mince', state.coinsEarnedTotal, 'teraz ' + state.coins)}
      ${statHtml('💎', 'Zarobené diamanty', state.diamondsEarnedTotal, 'teraz ' + state.diamonds)}
    </div>

    ${milestoneProfileHtml()}

    <h3 class="pf-section">🏅 Osobné rekordy</h3>
    <div class="pf-stats">
      ${statHtml('⏱', 'Najrýchlejšie puzzle', state.fastestSolve ? state.fastestSolve + ' s' : '–', 'bez chyby a nápovedy')}
      ${statHtml('📅', 'Najviac puzzle za deň', state.recordDaySolved || '–')}
      ${statHtml('🏔', 'Najťažšie vyriešené', state.hardestSolvedRating || '–', 'rating puzzle')}
      ${statHtml('🏆', 'Najvyšší rating', bestRating)}
      ${statHtml('⚡', 'Puzzle v rade', state.bestStreak)}
      ${statHtml('🔥', 'Najdlhšia séria dní', daysLabel(state.bestDayStreak))}
      ${statHtml('⚡', 'Puzzle Rush', state.rushBestScore, 'puzzle za 3 min')}
      ${statHtml('🛡', 'Prežitie', state.survivalBestScore, 'puzzle s 3 životmi')}
    </div>

    ${themesHtml()}
    ${achievementsHtml()}
    ${titlesHtml()}
    ${collectionsHtml()}
    ${treeHtml()}
  `
}

function achievementsHtml() {
  const unlocked = ACHIEVEMENTS.filter(a => state.unlockedAchievements.includes(a.id))
  const percent = Math.round((unlocked.length / ACHIEVEMENTS.length) * 100)
  const levels = Object.entries(ACHIEVEMENT_LEVELS).map(([lvl, l]) => {
    const total = ACHIEVEMENTS.filter(a => a.level === Number(lvl)).length
    const have = unlocked.filter(a => a.level === Number(lvl)).length
    return `<span class="pf-level level-${lvl}">${l.icon} ${have} / ${total}</span>`
  }).join('')
  return `
    <h3 class="pf-section">🏅 Achievementy <span>${unlocked.length} / ${ACHIEVEMENTS.length}</span></h3>
    <div class="pf-progress"><div style="width:${percent}%"></div></div>
    <div class="pf-levels">${levels}</div>
    <button class="pf-link" data-profile="achievements">Zobraziť všetky achievementy →</button>
  `
}

// Úspešnosť podľa taktických tém (dáta zbiera training.js pri každom puzzle)
function themesHtml() {
  const rows = Object.keys(PUZZLE_THEMES)
    .filter(t => t !== 'all')
    .map(t => {
      const s = state.themeStats[t] || { attempts: 0, solved: 0 }
      return { theme: t, label: PUZZLE_THEMES[t], ...s, rate: s.attempts ? s.solved / s.attempts : 0 }
    })
  const rated = rows.filter(r => r.attempts >= MIN_THEME_ATTEMPTS).sort((a, b) => b.rate - a.rate)
  const unrated = rows.filter(r => r.attempts < MIN_THEME_ATTEMPTS)
  if (rated.length === 0) {
    return `
      <h3 class="pf-section">🎯 Silné a slabé témy</h3>
      <p class="pf-empty">Vyrieš ešte pár puzzle — po ${MIN_THEME_ATTEMPTS} pokusoch v téme sa tu ukáže, ako ti ide.</p>`
  }
  const bar = r => {
    const pct = Math.round(r.rate * 100)
    const cls = pct >= 70 ? 'good' : pct >= 40 ? 'mid' : 'bad'
    return `
      <div class="pf-theme">
        <span class="pf-theme-label">${r.label}</span>
        <span class="pf-theme-bar"><span class="${cls}" style="width:${pct}%"></span></span>
        <span class="pf-theme-value">${pct} %<small>${r.solved}/${r.attempts}</small></span>
      </div>`
  }
  return `
    <h3 class="pf-section">🎯 Silné a slabé témy <span>od najlepšej</span></h3>
    <div class="pf-themes">${rated.map(bar).join('')}</div>
    ${unrated.length ? `<p class="pf-empty">Málo dát: ${unrated.map(r => r.label).join(', ')}</p>` : ''}
    <button class="pf-train" data-action="startTraining" data-profile="close">🎯 Trénuj slabé miesta</button>
  `
}

function titlesHtml() {
  const titles = getTitles()
  const unlocked = titles.filter(t => state.unlockedAchievements.includes(t.id))
  return `
    <h3 class="pf-section">🏷 Tituly <span>${unlocked.length} / ${titles.length} · získavajú sa za achievementy</span></h3>
    <div class="pf-titles">
      <button class="pf-title-chip ${state.equippedTitle ? '' : 'equipped'}" data-profile="title" data-id="">Bez titulu</button>
      ${titles.map(t => {
        const have = state.unlockedAchievements.includes(t.id)
        if (!have) {
          return `<span class="pf-title-chip locked" title="Získaš za achievement „${t.label}“: ${t.desc}">🔒 ${t.title}</span>`
        }
        return `<button class="pf-title-chip ${t.titleStyle ? 'title-' + t.titleStyle : 'title-level-' + t.level} ${state.equippedTitle === t.id ? 'equipped' : ''}"
                        data-profile="title" data-id="${t.id}" title="Za achievement „${t.label}“">${t.title}</button>`
      }).join('')}
    </div>`
}

function collectionsHtml() {
  return `<h3 class="pf-section">🎒 Zbierka <span>klikni na vec a nasadíš ju</span></h3>` +
    COLLECTIONS.map(c => {
      const all = getItemsOfType(c.type)
      // limitované veci sa rátajú len tým, čo ich majú (inak sa už nedajú získať)
      const countable = all.filter(i => !i.event || isOwned(i))
      const owned = countable.filter(isOwned)
        .sort((a, b) => RARITY_ORDER.indexOf(a.rarity) - RARITY_ORDER.indexOf(b.rarity))
      return `
        <div class="pf-collection">
          <div class="pf-collection-head"><b>${c.label}</b><span>${owned.length} / ${countable.length}</span></div>
          <div class="pf-items">
            ${owned.map(item => `
              <button class="pf-item rarity-${item.rarity} ${state[c.key] === item.id ? 'equipped' : ''}"
                      data-profile="equip" data-id="${item.id}" title="${item.name} (${RARITIES[item.rarity].name})">
                ${c.type === 'icon' ? avatarHtml(item.id, 'frame_none', 'sm')
                  : c.type === 'frame' ? avatarHtml(state.equippedIcon, item.id, 'sm')
                  : c.type === 'pieces' ? piecesPreviewHtml(item)
                  : nameHtml(item.id, item.name)}
              </button>`).join('')}
          </div>
        </div>`
    }).join('')
}

function treeHtml() {
  if (!hasDecoratedTree()) return ''
  return `
    <h3 class="pf-section">🎄 Môj vianočný stromček</h3>
    ${treeViewHtml()}
  `
}
