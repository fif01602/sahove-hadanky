// ZDIEĽANIE VÝSLEDKU DENNEJ VÝZVY — text v štýle Wordle:
//   🟩 vyriešené bez chyby · 🟨 vyriešené po chybe · 🟥 nevyriešené
// Na mobile otvorí systémové zdieľanie, inak skopíruje text do schránky.

import { state } from './state.js'
import { getTodayString } from './utils.js'
import { inviteLink } from './invite.js'

export const SITE_URL = 'https://fif01602.github.io/sahove-hadanky/'

export function hasSharableDaily() {
  return !!state.lastDailyShare && state.lastDailyShare.date === getTodayString()
}

function formatDate(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return d + '. ' + m + '. ' + y
}

function daysLabel(n) {
  if (n === 1) return '1 deň'
  if (n >= 2 && n <= 4) return n + ' dni'
  return n + ' dní'
}

export function buildShareText() {
  const r = state.lastDailyShare
  return [
    '♟ Šachové úlohy · Denná výzva ' + formatDate(r.date),
    r.grid + '  ' + r.score + '/' + r.total + (r.perfect ? ' 💎' : ''),
    '🔥 Séria dní: ' + daysLabel(state.dayStreak),
    inviteLink(),
  ].join('\n')
}

// btn = tlačidlo, na ktorom sa na chvíľu ukáže výsledok („Skopírované“)
export async function shareDailyResult(btn) {
  if (!hasSharableDaily()) return
  return shareText(buildShareText(), btn)
}

// Na mobile otvorí systémové zdieľanie, inak skopíruje text do schránky.
export async function shareText(text, btn) {
  const original = btn ? btn.innerHTML : ''
  const flash = label => {
    if (!btn) return
    btn.innerHTML = label
    setTimeout(() => { btn.innerHTML = original }, 2000)
  }

  // Systémové zdieľanie len na dotykových zariadeniach (na PC by otvorilo zbytočné okno)
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ text })
      return
    } catch (e) {
      if (e.name === 'AbortError') return // používateľ zdieľanie zrušil
    }
  }
  try {
    await navigator.clipboard.writeText(text)
    flash('✅ Skopírované — vlož to kamarátom')
  } catch (e) {
    // Schránka nedostupná (starý prehliadač) — ukážeme text na ručné skopírovanie
    window.prompt('Skopíruj výsledok (Ctrl+C):', text)
  }
}
