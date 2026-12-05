// VIANOČNÝ STROMČEK — súčasť eventu (záložka v okne eventu).
// Ozdoby sa kupujú za 🎁 a vešajú na miesta na stromčeku; kliknutím na
// zavesenú ozdobu sa zloží späť do zásoby. Stromček ostáva hráčovi.
//
// Druhy ozdôb:
//   ornament — kupuje sa po kusoch, visí na stromčeku (15 miest)
//   top      — špička stromčeka, kupuje sa raz, zavesená môže byť jedna
//   under    — pod stromčekom, po kusoch (3 miesta)
//   toggle   — efekt na celý stromček (svetielka, reťaz, sneh), kupuje sa raz

import { state, saveAll } from './state.js'
import { soundCorrect, soundAchievement } from './audio.js'

const DECORATIONS = [
  { id: 'ball_red',    kind: 'ornament', name: 'Červená guľa',     ball: '#e11d48', price: 2 },
  { id: 'ball_gold',   kind: 'ornament', name: 'Zlatá guľa',       ball: '#f59e0b', price: 2 },
  { id: 'ball_blue',   kind: 'ornament', name: 'Modrá guľa',       ball: '#2563eb', price: 2 },
  { id: 'ball_silver', kind: 'ornament', name: 'Strieborná guľa',  ball: '#cbd5e1', price: 2 },
  { id: 'ball_purple', kind: 'ornament', name: 'Fialová guľa',     ball: '#9333ea', price: 2 },
  { id: 'orn_candy',   kind: 'ornament', name: 'Cukrová palička',  emoji: '🍬', price: 3 },
  { id: 'orn_bell',    kind: 'ornament', name: 'Zvonček',          emoji: '🔔', price: 3 },
  { id: 'orn_snow',    kind: 'ornament', name: 'Vločka',           emoji: '❄️', price: 3 },
  { id: 'orn_star',    kind: 'ornament', name: 'Hviezdička',       emoji: '⭐', price: 4 },
  { id: 'orn_cookie',  kind: 'ornament', name: 'Medovník',         emoji: '🍪', price: 4 },

  { id: 'top_star',    kind: 'top', name: 'Zlatá hviezda',   emoji: '⭐', price: 10 },
  { id: 'top_bright',  kind: 'top', name: 'Žiariaca hviezda', emoji: '🌟', price: 15 },
  { id: 'top_angel',   kind: 'top', name: 'Anjelik',          emoji: '👼', price: 20 },

  { id: 'und_gift',    kind: 'under', name: 'Darček',    emoji: '🎁', price: 4 },
  { id: 'und_sock',    kind: 'under', name: 'Pančucha',  emoji: '🧦', price: 4 },
  { id: 'und_teddy',   kind: 'under', name: 'Medvedík',  emoji: '🧸', price: 6 },
  { id: 'und_train',   kind: 'under', name: 'Vláčik',    emoji: '🚂', price: 8 },

  { id: 'fx_lights',   kind: 'toggle', name: 'Svetielka',   emoji: '💡', price: 15 },
  { id: 'fx_tinsel',   kind: 'toggle', name: 'Zlatá reťaz', emoji: '✨', price: 10 },
  { id: 'fx_snow',     kind: 'toggle', name: 'Sneženie',    emoji: '🌨️', price: 12 },
]

const GROUPS = [
  { kind: 'ornament', label: '🔴 Guľky a ozdoby', hint: 'Kupujú sa po kusoch' },
  { kind: 'top',      label: '⭐ Špička',          hint: 'Na vrchol môže ísť jedna' },
  { kind: 'under',    label: '🎁 Pod stromček',    hint: 'Kupujú sa po kusoch' },
  { kind: 'toggle',   label: '✨ Efekty',          hint: 'Zapínajú sa na celý stromček' },
]

// Miesta na stromčeku v súradniciach SVG (viewBox 0 0 300 360).
const SLOTS = [
  { id: 'top', kind: 'top', x: 150, y: 24 },
  ...[[150, 62], [132, 100], [170, 95],
      [112, 150], [150, 135], [188, 152], [130, 185], [175, 190],
      [95, 228], [135, 215], [170, 232], [205, 222], [115, 262], [155, 266], [198, 262]]
    .map(([x, y], i) => ({ id: 'o' + i, kind: 'ornament', x, y })),
  { id: 'u0', kind: 'under', x: 86, y: 320 },
  { id: 'u1', kind: 'under', x: 214, y: 320 },
  { id: 'u2', kind: 'under', x: 150, y: 340 },
]

// Body svetielok a ich farby (pri zapnutých svetielkach)
const LIGHTS = [
  [140, 55], [160, 75], [125, 112], [178, 118],
  [102, 165], [135, 158], [165, 170], [200, 168], [95, 195], [215, 196],
  [80, 250], [112, 240], [150, 248], [188, 240], [222, 250], [70, 280], [130, 282], [180, 280], [232, 280],
]
const LIGHT_COLORS = ['#fde047', '#f87171', '#60a5fa', '#4ade80', '#f0abfc']

let selectedId = null   // ozdoba vybraná na zavesenie
let message = ''

const decoById = id => DECORATIONS.find(d => d.id === id)
const owned = id => state.treeOwned[id] || 0
const placedCount = id => Object.values(state.treeSlots).filter(v => v === id).length
const freeCount = id => owned(id) - placedCount(id)
const isSingle = d => d.kind === 'top' || d.kind === 'toggle'

function decoVisualHtml(d) {
  if (d.ball) return `<span class="deco-ball" style="--ball:${d.ball}"></span>`
  return `<span class="deco-emoji">${d.emoji}</span>`
}

// KLIKY (volá event.js pre prvky s data-tree) ----------------------------

export function handleTreeClick(el) {
  const action = el.dataset.tree
  const id = el.dataset.id
  message = ''

  if (action === 'buy') buy(id)
  else if (action === 'select') selectedId = selectedId === id ? null : id
  else if (action === 'toggle') {
    state.treeToggles[id] = !state.treeToggles[id]
    saveAll()
  }
  else if (action === 'slot') clickSlot(el.dataset.slot)
}

function buy(id) {
  const d = decoById(id)
  if (!d || state.giftCoins < d.price) return
  if (isSingle(d) && owned(id) > 0) return
  state.giftCoins -= d.price
  state.treeOwned[id] = owned(id) + 1
  if (d.kind === 'toggle') state.treeToggles[id] = true // efekt sa rovno zapne
  else selectedId = id                                   // a ozdoba je pripravená na zavesenie
  message = '🎉 Kúpené: ' + d.name + (d.kind === 'toggle' ? '' : ' — klikni na miesto na stromčeku')
  saveAll()
  soundAchievement()
}

function clickSlot(slotId) {
  const slot = SLOTS.find(s => s.id === slotId)
  const current = state.treeSlots[slotId]
  const selected = selectedId && decoById(selectedId)

  // Vybraná ozdoba, ktorá na toto miesto patrí → zavesiť (prípadne vymeniť).
  if (selected && selected.kind === slot.kind && current !== selectedId) {
    if (freeCount(selectedId) <= 0) {
      message = 'Nemáš voľnú ozdobu „' + selected.name + '“ — kúp ďalšiu alebo niektorú zlož.'
      return
    }
    state.treeSlots[slotId] = selectedId
    if (freeCount(selectedId) <= 0) selectedId = null
    saveAll()
    soundCorrect()
    return
  }

  // Vybraná ozdoba sem nepatrí (napr. guľka na špičku) → nič nezložiť.
  if (selected && selected.kind !== slot.kind) {
    message = '„' + selected.name + '“ sem nepatrí — vyber zvýraznené miesto.'
    return
  }

  // Inak klik na zavesenú ozdobu ju zloží späť do zásoby.
  if (current) {
    delete state.treeSlots[slotId]
    saveAll()
  }
}

// VYKRESLENIE ----------------------------------------------------------

export function treeTabHtml() {
  const selected = selectedId && decoById(selectedId)
  const hint = selected
    ? `Vyber miesto pre: <b>${selected.name}</b> <button class="tree-cancel" data-tree="select" data-id="${selected.id}">Zrušiť</button>`
    : 'Klikni na <b>Zavesiť</b> a potom na miesto na stromčeku. Klikom na ozdobu ju zložíš.'
  return `
    <div class="tree-stage ${selected ? 'placing placing-' + selected.kind : ''}">
      ${treeSvg()}
      ${state.treeToggles.fx_snow ? snowHtml() : ''}
      ${SLOTS.map(slotHtml).join('')}
    </div>
    <p class="tree-hint">${hint}</p>
    ${message ? `<div class="shop-message">${message}</div>` : ''}
    ${GROUPS.map(groupHtml).join('')}
  `
}

// Stromček len na pozeranie (stránka profilu) — ozdoby nie sú klikateľné.
export function hasDecoratedTree() {
  return Object.keys(state.treeSlots).length > 0 || Object.values(state.treeToggles).some(Boolean)
}

export function treeViewHtml() {
  return `
    <div class="tree-stage tree-readonly">
      ${treeSvg()}
      ${state.treeToggles.fx_snow ? snowHtml() : ''}
      ${SLOTS.filter(slot => state.treeSlots[slot.id]).map(slot => {
        const d = decoById(state.treeSlots[slot.id])
        return `<span class="tree-slot slot-${slot.kind} filled" style="left:${(slot.x / 300) * 100}%;top:${(slot.y / 360) * 100}%" title="${d.name}">${decoVisualHtml(d)}</span>`
      }).join('')}
    </div>`
}

function treeSvg() {
  const lights = state.treeToggles.fx_lights
    ? LIGHTS.map(([x, y], i) =>
        `<circle class="tree-light" cx="${x}" cy="${y}" r="3.6" fill="${LIGHT_COLORS[i % LIGHT_COLORS.length]}" style="animation-delay:${(i % 5) * 0.3}s"/>`).join('')
    : ''
  const tinsel = state.treeToggles.fx_tinsel
    ? `<g class="tree-tinsel">
         <path d="M128,88 Q150,104 176,84"/>
         <path d="M98,150 Q150,178 204,146"/>
         <path d="M80,200 Q150,232 222,196"/>
         <path d="M66,250 Q150,286 238,246"/>
       </g>`
    : ''
  return `
    <svg class="tree-svg" viewBox="0 0 300 360" aria-hidden="true">
      <ellipse cx="150" cy="335" rx="120" ry="16" fill="rgba(255,255,255,0.12)"/>
      <rect x="132" y="282" width="36" height="40" rx="4" fill="#7c4a1e"/>
      <polygon points="150,150 45,288 255,288" fill="#166534"/>
      <polygon points="150,80 68,205 232,205" fill="#15803d"/>
      <polygon points="150,30 95,128 205,128" fill="#16a34a"/>
      <polygon points="150,150 45,288 150,288" fill="rgba(0,0,0,0.12)"/>
      <polygon points="150,80 68,205 150,205" fill="rgba(0,0,0,0.12)"/>
      <polygon points="150,30 95,128 150,128" fill="rgba(0,0,0,0.12)"/>
      ${tinsel}
      ${lights}
    </svg>`
}

function snowHtml() {
  return `<div class="tree-snow">${Array.from({ length: 14 }, (_, i) =>
    `<span style="left:${(i * 37) % 100}%;animation-delay:${(i * 0.7) % 5}s;animation-duration:${5 + (i % 4)}s">❄</span>`).join('')}</div>`
}

function slotHtml(slot) {
  const d = state.treeSlots[slot.id] && decoById(state.treeSlots[slot.id])
  const style = `left:${(slot.x / 300) * 100}%;top:${(slot.y / 360) * 100}%`
  return `
    <button class="tree-slot slot-${slot.kind} ${d ? 'filled' : 'empty'}" style="${style}"
            data-tree="slot" data-slot="${slot.id}" title="${d ? d.name + ' — klikni pre zloženie' : 'Voľné miesto'}">
      ${d ? decoVisualHtml(d) : ''}
    </button>`
}

function groupHtml(group) {
  const items = DECORATIONS.filter(d => d.kind === group.kind)
  return `
    <div class="tree-group">
      <div class="tree-group-head"><b>${group.label}</b><span>${group.hint}</span></div>
      <div class="tree-items">${items.map(decoCardHtml).join('')}</div>
    </div>`
}

function decoCardHtml(d) {
  const have = owned(d.id)
  const free = freeCount(d.id)
  let info = ''
  let actions = ''

  if (d.kind === 'toggle') {
    if (have) {
      const on = !!state.treeToggles[d.id]
      actions = `<button class="tree-btn ${on ? 'on' : ''}" data-tree="toggle" data-id="${d.id}">${on ? '✓ Zapnuté' : 'Zapnúť'}</button>`
    }
  } else if (have) {
    info = d.kind === 'top'
      ? (placedCount(d.id) ? 'Na stromčeku' : 'V zásobe')
      : `Voľné: ${free} / ${have}`
    if (free > 0) {
      actions = `<button class="tree-btn ${selectedId === d.id ? 'on' : ''}" data-tree="select" data-id="${d.id}">${selectedId === d.id ? 'Vyber miesto…' : 'Zavesiť'}</button>`
    }
  }

  if (!(isSingle(d) && have)) {
    const can = state.giftCoins >= d.price
    actions += `<button class="tree-btn buy" data-tree="buy" data-id="${d.id}" ${can ? '' : 'disabled'}>${isSingle(d) ? '' : '+1 '}🎁 ${d.price}</button>`
  }

  return `
    <div class="tree-card ${selectedId === d.id ? 'selected' : ''}">
      <div class="tree-card-visual">${decoVisualHtml(d)}</div>
      <div class="tree-card-name">${d.name}</div>
      ${info ? `<div class="tree-card-info">${info}</div>` : ''}
      <div class="tree-card-actions">${actions}</div>
    </div>`
}
