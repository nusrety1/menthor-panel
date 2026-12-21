import type { CalendarEvent } from '../../types/panel'
import { cn } from '../../utils/cn'
import { calendarTypeStyles, eventsByDay, formatEventTime, monthGridDays, WEEKDAYS } from './calendarUtils'

const MAX_CHIPS = 3

/**
 * A Monday-first month grid. Clicking a day's empty area plans a new event on
 * that day; clicking an event opens it.
 */
export function MonthGrid({
  month,
  today,
  events,
  onDayClick,
  onEventClick,
}: {
  /** First day of the month, `YYYY-MM-DD`. */
  month: string
  today: string
  events: CalendarEvent[]
  onDayClick?: (day: string) => void
  onEventClick: (event: CalendarEvent) => void
}) {
  const byDay = eventsByDay(events)
  const days = monthGridDays(month)

  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[720px] grid-cols-7 border-l border-t border-slate-200">
        {WEEKDAYS.map((weekday) => (
          <div key={weekday} className="border-b border-r border-slate-200 bg-slate-50 px-2 py-1.5 text-xs font-semibold text-slate-500">
            {weekday}
          </div>
        ))}
        {days.map((day) => {
          const inMonth = day.slice(0, 7) === month.slice(0, 7)
          const dayEvents = byDay.get(day) ?? []
          const hidden = dayEvents.length - MAX_CHIPS

          return (
            <div
              key={day}
              role={onDayClick ? 'button' : undefined}
              tabIndex={onDayClick ? 0 : undefined}
              aria-label={onDayClick ? `${day} için etkinlik ekle` : undefined}
              onClick={() => onDayClick?.(day)}
              onKeyDown={(keyEvent) => {
                if (onDayClick && (keyEvent.key === 'Enter' || keyEvent.key === ' ')) {
                  keyEvent.preventDefault()
                  onDayClick(day)
                }
              }}
              className={cn(
                'min-h-28 border-b border-r border-slate-200 p-1.5 align-top transition-colors',
                inMonth ? 'bg-white' : 'bg-slate-50/70',
                onDayClick && 'cursor-pointer hover:bg-brand-50/40',
              )}
            >
              <div className="mb-1 flex justify-end">
                <span
                  className={cn(
                    'flex size-6 items-center justify-center rounded-full text-xs',
                    day === today ? 'bg-brand-600 font-semibold text-white' : inMonth ? 'text-slate-700' : 'text-slate-400',
                  )}
                >
                  {Number(day.slice(8))}
                </span>
              </div>
              <div className="space-y-1">
                {dayEvents.slice(0, MAX_CHIPS).map((event) => (
                  <button
                    key={`${event.id}-${day}`}
                    type="button"
                    title={`${event.type_label}: ${event.title} (${formatEventTime(event)})`}
                    onClick={(clickEvent) => {
                      clickEvent.stopPropagation()
                      onEventClick(event)
                    }}
                    className={cn(
                      'block w-full truncate rounded px-1.5 py-0.5 text-left text-[11px] font-medium ring-1 ring-inset',
                      calendarTypeStyles[event.type],
                      event.status === 'cancelled' && 'line-through opacity-60',
                    )}
                  >
                    {!event.all_day ? <span className="mr-1 tabular-nums">{formatEventTime(event).split('–')[0]}</span> : null}
                    {event.title}
                  </button>
                ))}
                {hidden > 0 ? (
                  <p className="px-1 text-[11px] font-medium text-slate-500">+{hidden} etkinlik daha</p>
                ) : null}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
