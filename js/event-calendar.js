// KALENDÁR EVENTOV — tlačidlo pod bannerom otvorí prehľad všetkých eventov a updatov
// s termínmi a živými odpočtami (začína o… / končí o… / skončil).
// Časy sú miestne; end chýba pri updatoch, ktoré len vyjdú a ostanú.
// endLabel = ako vypísať koniec, keď end je polnoc nasledujúceho dňa.

export const CALENDAR = [
  { icon: '🎄', name: 'Vianočný event', start: '2026-12-03T00:00:00', end: '2027-01-07T00:00:00', endLabel: '6. 1. 2027' },
  { icon: '🃏', name: 'Album kariet + Týždenný turnaj + Režim učiteľa', kind: 'Update', start: '2026-12-10T20:30:00' },
  { icon: '♟️', name: 'Súperi + Blitz duel', kind: 'Update', start: '2026-12-12T20:00:00' },
  { icon: '🏫', name: 'Triedna výzva', kind: 'Mini update', start: '2026-12-13T10:00:00' },
  { icon: '🎆', name: 'Ohňostroj', kind: 'Mini update', start: '2026-12-24T20:00:00' },
  { icon: '🥂', name: 'Silvester — spoločný ohňostroj', kind: 'Mini event', start: '2026-12-31T00:00:00', end: '2027-01-02T00:00:00', endLabel: '1. 1. 2027' },
  { icon: '🎯', name: 'Novoročné predsavzatie', kind: 'Mini event', start: '2027-01-01T00:00:00', end: '2027-02-01T00:00:00', endLabel: '31. 1. 2027' },
  { icon: '🏛️', name: 'Exploring Masters', kind: 'Nový herný mód + event Majstri šachu', start: '2027-01-06T20:00:00', end: '2027-02-16T20:00:00' },
  { icon: '🎓', name: 'Šachová akadémia', kind: 'Nový herný mód', start: '2027-01-30T20:00:00' },
  { icon: '🎭', name: 'Fašiangy', kind: 'Mini event', start: '2027-02-05T20:00:00', end: '2027-02-10T00:00:00', endLabel: '9. 2. 2027' },
  { icon: '💘', name: 'Valentínsky mini event', kind: 'Mini event', start: '2027-02-12T20:00:00', end: '2027-02-15T20:00:00' },
  { icon: '🌸', name: 'Jarná záhrada', start: '2027-02-16T20:00:00', end: '2027-03-14T20:00:00' },
  { icon: '🐣', name: 'Veľká noc', start: '2027-03-14T20:00:00', end: '2027-04-05T20:00:00' },
  { icon: '🗺️', name: 'Šachová výprava', start: '2027-04-05T20:00:00', note: 'termín sa môže posunúť' },
  { icon: '🌍', name: 'Deň Zeme — spoločný les', kind: 'Mini event', start: '2027-04-22T00:00:00', end: '2027-04-26T00:00:00', endLabel: '25. 4. 2027' },
]

let tick = null
const $ = id => document.getElementById(id)

export function openCalendar() {
  $('calendarModal').classList.add('open')
  $('calendarBackdrop').classList.add('open')
  render()
  clearInterval(tick)
  tick = setInterval(render, 1000)
}

export function closeCalendar() {
  clearInterval(tick)
  $('calendarModal').classList.remove('open')
  $('calendarBackdrop').classList.remove('open')
}

function fmtDate(iso) {
  const d = new Date(iso)
  const time = d.getHours() || d.getMinutes() ? ` o ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}` : ''
  return `${d.getDate()}. ${d.getMonth() + 1}. ${d.getFullYear()}${time}`
}

function countdown(ms) {
  const t = Math.floor(ms / 1000)
  const d = Math.floor(t / 86400), h = Math.floor(t % 86400 / 3600), m = Math.floor(t % 3600 / 60), s = t % 60
  return `${d ? d + 'd ' : ''}${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`
}

function status(e, now) {
  const start = new Date(e.start).getTime()
  const end = e.end ? new Date(e.end).getTime() : null
  if (now < start) return { cls: 'soon', text: `⏳ Začína o <b>${countdown(start - now)}</b>` }
  if (end && now < end) return { cls: 'live', text: `🟢 Prebieha · končí o <b>${countdown(end - now)}</b>` }
  if (end) return { cls: 'past', text: '✔ Skončil' }
  return { cls: 'live', text: '🟢 Už je v hre' }
}

// Staré položky v kalendári zavadzajú: update zmizne 3 dni po vydaní, event 3 dni po skončení.
const KEEP_MS = 3 * 86400000
const visible = (e, now) => now < new Date(e.end || e.start).getTime() + KEEP_MS

function render() {
  const now = Date.now()
  const rows = CALENDAR.filter(e => visible(e, now)).map(e => {
    const st = status(e, now)
    const dates = e.end
      ? `${fmtDate(e.start)} – ${e.endLabel || fmtDate(e.end)}`
      : `od ${fmtDate(e.start)}`
    return `
      <div class="cal-item cal-${st.cls}">
        <div class="cal-icon">${e.icon}</div>
        <div class="cal-body">
          <div class="cal-name">${e.name}${e.kind ? `<span class="cal-kind">${e.kind}</span>` : ''}</div>
          <div class="cal-dates">${dates}${e.note ? ` · ${e.note}` : ''}</div>
          <div class="cal-status">${st.text}</div>
        </div>
      </div>`
  }).join('')
  $('calendarModal').innerHTML = `
    <div class="mx-head">
      <h3>📅 Kalendár eventov</h3>
      <button class="mx-close" data-action="closeCalendar">✕</button>
    </div>
    <div class="cal-list">${rows}</div>
    <div class="cal-secret" title="🤫">psst… tajný kód: KALENDAR</div>`
}
