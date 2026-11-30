// Las fechas llegan en UTC: se muestran siempre en hora de Colombia
const TIME_ZONE = 'America/Bogota'

const dateTimeFormatter = new Intl.DateTimeFormat('es-CO', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZone: TIME_ZONE,
})

// "28 nov 2026, 2:30 p. m."
export function formatColombiaDateTime(isoDateTime: string): string {
  return dateTimeFormatter.format(new Date(isoDateTime))
}

const relativeFormatter = new Intl.RelativeTimeFormat('es-CO', { numeric: 'auto' })

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 60 * 60],
  ['month', 30 * 24 * 60 * 60],
  ['week', 7 * 24 * 60 * 60],
  ['day', 24 * 60 * 60],
  ['hour', 60 * 60],
  ['minute', 60],
]

// "hace 3 días", "hace 2 horas", "ahora"
export function formatRelative(isoDateTime: string, now = Date.now()): string {
  const seconds = Math.round((new Date(isoDateTime).getTime() - now) / 1000)
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) return relativeFormatter.format(Math.round(seconds / size), unit)
  }
  return 'ahora'
}
