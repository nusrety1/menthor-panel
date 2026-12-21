import type { CalendarEvent, CalendarEventType } from '../../types/panel'

/** The calendar always shows Turkey's time, whatever the viewer's device says. */
export const CALENDAR_TIMEZONE = 'Europe/Istanbul'

const partsFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: CALENDAR_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/** An instant as Istanbul date (`YYYY-MM-DD`) and time (`HH:mm`). */
export function istanbulParts(iso: string): { date: string; time: string } {
  const parts = Object.fromEntries(partsFormatter.formatToParts(new Date(iso)).map((part) => [part.type, part.value]))

  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` }
}

export function todayInIstanbul(): string {
  return istanbulParts(new Date().toISOString()).date
}

/** `YYYY-MM-DD` arithmetic on plain calendar dates (no time zones involved). */
export function addDays(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number)
  const value = new Date(Date.UTC(year, month - 1, day + days))

  return value.toISOString().slice(0, 10)
}

export function monthStart(date: string): string {
  return `${date.slice(0, 7)}-01`
}

export function addMonths(monthFirstDay: string, months: number): string {
  const [year, month] = monthFirstDay.split('-').map(Number)
  const value = new Date(Date.UTC(year, month - 1 + months, 1))

  return value.toISOString().slice(0, 10)
}

/** Monday-first weeks covering the month: 35 or 42 days. */
export function monthGridDays(monthFirstDay: string): string[] {
  const [year, month] = monthFirstDay.split('-').map(Number)
  const weekday = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7
  const first = addDays(monthFirstDay, -weekday)
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const cells = Math.ceil((weekday + daysInMonth) / 7) * 7

  return Array.from({ length: cells }, (_, index) => addDays(first, index))
}

export function formatMonth(monthFirstDay: string): string {
  const [year, month] = monthFirstDay.split('-').map(Number)

  return new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, month - 1, 1)),
  )
}

export function formatDayLong(date: string): string {
  const [year, month, day] = date.split('-').map(Number)

  return new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', weekday: 'long', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, month - 1, day)),
  )
}

export const WEEKDAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']

/** The Istanbul days an event covers. */
export function eventDays(event: Pick<CalendarEvent, 'starts_at' | 'ends_at'>): string[] {
  const start = istanbulParts(event.starts_at).date
  const end = event.ends_at ? istanbulParts(event.ends_at).date : start
  const days: string[] = []

  for (let day = start; day <= end && days.length < 400; day = addDays(day, 1)) {
    days.push(day)
  }

  return days
}

/** Groups events by the days they cover. */
export function eventsByDay(events: CalendarEvent[]): Map<string, CalendarEvent[]> {
  const map = new Map<string, CalendarEvent[]>()

  for (const event of events) {
    for (const day of eventDays(event)) {
      map.set(day, [...(map.get(day) ?? []), event])
    }
  }

  return map
}

/** "10:00–10:40", "Tüm gün", or "14 Oca 10:00 – 16 Oca". */
export function formatEventTime(event: CalendarEvent): string {
  const start = istanbulParts(event.starts_at)
  const end = event.ends_at ? istanbulParts(event.ends_at) : null

  if (event.all_day) {
    return end && end.date !== start.date ? `${shortDate(start.date)} – ${shortDate(end.date)}` : 'Tüm gün'
  }

  if (!end) return start.time
  if (end.date === start.date) return `${start.time}–${end.time}`

  return `${shortDate(start.date)} ${start.time} – ${shortDate(end.date)} ${end.time}`
}

function shortDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number)

  return new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, month - 1, day)),
  )
}

export const calendarTypeLabels: Record<CalendarEventType, string> = {
  exam: 'Sınav',
  assignment: 'Ödev teslimi',
  study_session: 'Etüt',
  activity: 'Etkinlik',
  holiday: 'Tatil',
  exam_week: 'Sınav haftası',
}

/** Chip colours per type (Tailwind classes). */
export const calendarTypeStyles: Record<CalendarEventType, string> = {
  exam: 'bg-rose-50 text-rose-800 ring-rose-200',
  assignment: 'bg-amber-50 text-amber-800 ring-amber-200',
  study_session: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  activity: 'bg-sky-50 text-sky-800 ring-sky-200',
  holiday: 'bg-slate-100 text-slate-700 ring-slate-300',
  exam_week: 'bg-violet-50 text-violet-800 ring-violet-200',
}

export const calendarTypeDots: Record<CalendarEventType, string> = {
  exam: 'bg-rose-500',
  assignment: 'bg-amber-500',
  study_session: 'bg-emerald-500',
  activity: 'bg-sky-500',
  holiday: 'bg-slate-400',
  exam_week: 'bg-violet-500',
}
