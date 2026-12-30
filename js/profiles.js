// 👥 VIAC PROFILOV NA JEDNOM ZARIADENÍ + 🔒 PIN
// Každý profil má vlastný postup (mince, rating, veci…). Aktívny profil žije v bežných
// kľúčoch localStorage; ostatné sú odložené v 'profileData:<id>' (JSON všetkých kľúčov).
// Prepnutie: odloží aktívny, vyloží cieľový a obnoví stránku. Kľúče zariadenia
// (admin, čas, vydané updaty… — isSkipped z backup.js) sa neprepínajú.
// PIN (4 číslice, uložený len ako odtlačok SHA-256): pýta sa pri otvorení hry a pri
// prepnutí na zamknutý profil. Je to zámok pre súrodencov, nie bankový trezor.
// localStorage 'profiles': { active, list: [{ id, name, icon, pin }] }

import { state, saveAll } from './state.js'
import { itemById } from './shop.js'
import { isSkipped } from './backup.js'

const MAX = 4
const META = 'profiles'
const DATA = 'profileData:'
const $ = id => document.getElementById(id)
const esc = t => String(t || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

let view = 'list' // list | new | pin-set | pin-ask
let askFor = null  // { id, then: 'switch' | 'delete' | 'unlock' }
let msg = ''

const myIcon = () => (itemById(state.equippedIcon) || {}).value || '♟'

function load() {
  let m = null
  try { m = JSON.parse(localStorage.getItem(META)) } catch {}
  if (!m || !Array.isArray(m.list) || !m.list.length) m = { active: 'p1', list: [{ id: 'p1', name: state.profileName, icon: myIcon(), pin: '' }] }
  const me = m.list.find(p => p.id === m.active)
  if (me) { me.name = state.profileName; me.icon = myIcon() } // aktívny profil podľa aktuálneho mena a ikony
  return m
}
const save = m => localStorage.setItem(META, JSON.stringify(m))
const active = () => { const m = load(); return m.list.find(p => p.id === m.active) }
// otvorenie hry so zamknutým profilom: kým nezadá PIN, môže len prepnúť na iný profil
let lockedId = null
const isLocked = () => !!lockedId

async function hashPin(id, pin) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('sachove-ulohy:' + id + ':' + pin))
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('')
}
const pinOk = async (p, pin) => !p.pin || p.pin === await hashPin(p.id, pin)

function liveKeys() {
  const out = {}
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)
    if (!isSkipped(k)) out[k] = localStorage.getItem(k)
  }
  return out
}

function putKeys(data) {
  Object.keys(liveKeys()).forEach(k => localStorage.removeItem(k))
  Object.entries(data).forEach(([k, v]) => { if (!isSkipped(k)) localStorage.setItem(k, v) })
}

// Prepne na profil id (PIN už musí byť overený).
function switchTo(id) {
  const m = load()
  if (id === m.active || !m.list.some(p => p.id === id)) return
  saveAll()
  save(m)
  const cur = liveKeys()
  const from = m.active
  try {
    localStorage.setItem(DATA + from, JSON.stringify(cur))
    putKeys(JSON.parse(localStorage.getItem(DATA + id) || '{}'))
    localStorage.removeItem(DATA + id)
    m.active = id
    save(m)
  } catch {
    try { putKeys(cur); localStorage.removeItem(DATA + from) } catch {}
    msg = '❌ Prepnutie sa nepodarilo — úložisko v prehliadači je plné.'
    return render()
  }
  sessionStorage.setItem('pinOk', id)
  Storage.prototype.setItem = () => {} // stará stránka už nesmie nič zapísať
  location.reload()
}

function addProfile(name, kid = false) {
  const m = load()
  name = name.trim().slice(0, 20)
  if (!name) { msg = '❌ Napíš meno.'; return render() }
  if (m.list.length >= MAX) { msg = `❌ Najviac ${MAX} profily na jednom zariadení.`; return render() }
  const id = 'p' + Date.now().toString(36)
  m.list.push({ id, name, icon: '♟', pin: '' })
  save(m)
  localStorage.setItem(DATA + id, JSON.stringify({ profileName: name, ...(kid ? { kidMode: '1' } : {}) }))
  switchTo(id)
}

function deleteProfile(id) {
  const m = load()
  if (id === m.active) return
  m.list = m.list.filter(p => p.id !== id)
  save(m)
  localStorage.removeItem(DATA + id)
  msg = '🗑️ Profil zmazaný.'
  view = 'list'
  render()
}

// ---------- okno ----------

function listHtml() {
  const m = load()
  const locked = isLocked()
  return `
    <p class="pr-intro">Každý profil má vlastné mince, rating, veci aj postup. Hodí sa, keď hrá viac ľudí na jednom zariadení.</p>
    ${m.list.map(p => `<div class="pr-row ${p.id === m.active ? 'on' : ''}">
        <span class="pr-ic">${esc(p.icon)}</span><span class="pr-name"><b>${esc(p.name)}</b>${p.pin ? ' 🔒' : ''}${p.id === m.active ? '<small>práve hráš</small>' : ''}</span>
        ${p.id === m.active ? (locked ? '' : `<button data-pr="pinset">${p.pin ? '🔒 Zmeniť PIN' : '🔒 Nastaviť PIN'}</button>`)
          : `<button class="pr-go" data-pr="switch" data-id="${p.id}">▶ Prepnúť</button>${locked ? '' : `<button class="pr-del" data-pr="del" data-id="${p.id}" title="Zmazať profil">🗑️</button>`}`}
      </div>`).join('')}
    ${locked ? '' : m.list.length < MAX ? '<button class="pr-wide" data-pr="new">➕ Nový profil</button>' : `<p class="pr-note">Na jednom zariadení môžu byť najviac ${MAX} profily.</p>`}`
}

function pinPad(title, sub, action, extra = '') {
  return `<p class="pr-intro"><b>${title}</b><br>${sub}</p>
    <input id="prPin" class="pr-pin" type="password" inputmode="numeric" maxlength="4" pattern="[0-9]*" autocomplete="off" placeholder="••••">
    <button class="pr-wide" data-pr="${action}">${action === 'pinsave' ? '💾 Uložiť PIN' : '🔓 Potvrdiť'}</button>${extra}`
}

function bodyHtml() {
  if (view === 'new') return `<p class="pr-intro">Nový profil začína od nuly (dostane aj darčeky pre nováčikov).</p>
    <input id="prName" class="pr-input" maxlength="20" placeholder="Meno, napr. Ema">
    <label class="pr-kid"><input type="checkbox" id="prKid"> 🧒 Detský režim (väčšie tlačidlá, ľahké úlohy, jednoduchšie menu)</label>
    <button class="pr-wide" data-pr="create">✅ Vytvoriť a prepnúť</button><button class="pr-link" data-pr="back">← Späť</button>`
  if (view === 'pin-set') {
    const me = active()
    return pinPad('🔒 PIN pre tvoj profil', 'Zadaj 4 číslice. Pri otvorení hry a pri prepnutí na tvoj profil sa bude pýtať.', 'pinsave',
      `${me.pin ? '<button class="pr-link" data-pr="pinoff">🔓 Zrušiť PIN</button>' : ''}<button class="pr-link" data-pr="back">← Späť</button>`)
  }
  if (view === 'pin-ask') {
    const p = load().list.find(x => x.id === askFor.id) || {}
    return pinPad(`🔒 ${esc(p.name)}`, askFor.then === 'delete' ? 'Na zmazanie profilu zadaj jeho PIN.' : 'Zadaj PIN tohto profilu.', 'pinok',
      askFor.then === 'unlock' ? '' : '<button class="pr-link" data-pr="back">← Späť</button>')
  }
  return listHtml()
}

function render() {
  const el = $('profilesModal')
  if (!el) return
  const locked = isLocked()
  el.innerHTML = `<div class="pr-head"><h2>👥 Profily</h2>${locked ? '' : '<button class="pr-close" data-pr="close" title="Zavrieť">✕</button>'}</div>
    ${msg ? `<div class="pr-msg">${msg}</div>` : ''}${bodyHtml()}
    ${locked && view === 'pin-ask' && askFor && askFor.then === 'unlock' ? '<button class="pr-link" data-pr="others">👥 Hrať za iný profil</button>' : ''}
    ${locked && view === 'list' ? '<button class="pr-link" data-pr="unlockview">🔓 Späť na zadanie PIN</button>' : ''}`
  const inp = $('prPin') || $('prName')
  if (inp && !matchMedia('(pointer: coarse)').matches) inp.focus()
}

export function openProfiles() {
  if (isLocked()) return
  view = 'list'; askFor = null; msg = ''
  $('profilesModal').classList.add('open')
  $('profilesBackdrop').classList.add('open')
  render()
}

export function closeProfiles() {
  if (isLocked()) return // zamknutý profil sa nedá len tak zavrieť
  $('profilesModal').classList.remove('open')
  $('profilesBackdrop').classList.remove('open')
}

async function onAction(a, el) {
  const m = load()
  msg = ''
  if (a === 'close') return closeProfiles()
  if (a === 'back') { askFor = null; view = 'list'; return render() }
  if (a === 'unlockview') { askFor = { id: lockedId, then: 'unlock' }; view = 'pin-ask'; return render() }
  if (a === 'new') { view = 'new'; return render() }
  if (a === 'create') return addProfile($('prName').value, $('prKid') && $('prKid').checked)
  if (a === 'pinset') { view = 'pin-set'; return render() }
  if (a === 'others') { askFor = null; view = 'list'; return render() }
  const target = m.list.find(p => p.id === el.dataset.id)
  if (a === 'switch' || a === 'del') {
    if (!target) return
    if (a === 'del' && el.dataset.confirm !== '1' && !target.pin) { el.dataset.confirm = '1'; el.textContent = 'Naozaj?'; return }
    if (target.pin) { askFor = { id: target.id, then: a === 'del' ? 'delete' : 'switch' }; view = 'pin-ask'; return render() }
    return a === 'del' ? deleteProfile(target.id) : switchTo(target.id)
  }
  const pin = ($('prPin') || {}).value || ''
  if (a === 'pinsave' || a === 'pinok') {
    if (!/^\d{4}$/.test(pin)) { msg = '❌ PIN musí mať 4 číslice.'; return render() }
  }
  if (a === 'pinsave') {
    const me = m.list.find(p => p.id === m.active)
    me.pin = await hashPin(me.id, pin)
    save(m)
    sessionStorage.setItem('pinOk', me.id)
    msg = '🔒 PIN uložený. Zapamätaj si ho!'
    view = 'list'
    return render()
  }
  if (a === 'pinoff') {
    const me = m.list.find(p => p.id === m.active)
    me.pin = ''
    save(m)
    msg = '🔓 PIN zrušený.'
    view = 'list'
    return render()
  }
  if (a === 'pinok') {
    const p = m.list.find(x => x.id === askFor.id)
    if (!p || !await pinOk(p, pin)) { msg = '❌ Zlý PIN.'; return render() }
    const then = askFor.then
    if (then === 'unlock') {
      sessionStorage.setItem('pinOk', p.id)
      askFor = null
      lockedId = null
      $('profilesModal').classList.remove('pr-locked')
      $('profilesBackdrop').classList.remove('pr-locked')
      return closeProfiles()
    }
    if (then === 'delete') { askFor = null; return deleteProfile(p.id) }
    return switchTo(p.id)
  }
}

export function initProfiles() {
  const el = $('profilesModal')
  if (!el) return
  const m = load()
  save(m)
  el.addEventListener('click', e => { const b = e.target.closest('[data-pr]'); if (b) onAction(b.dataset.pr, b) })
  el.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return
    if (e.target.id === 'prPin') onAction(view === 'pin-set' ? 'pinsave' : 'pinok', e.target)
    if (e.target.id === 'prName') onAction('create', e.target)
  })
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && el.classList.contains('open')) closeProfiles() })
  // 🔒 zamknutý profil: pri otvorení hry najprv PIN
  const me = m.list.find(p => p.id === m.active)
  if (me && me.pin && sessionStorage.getItem('pinOk') !== me.id) {
    askFor = { id: me.id, then: 'unlock' }
    lockedId = me.id
    view = 'pin-ask'
    el.classList.add('open', 'pr-locked')
    $('profilesBackdrop').classList.add('open', 'pr-locked')
    render()
  }
}
