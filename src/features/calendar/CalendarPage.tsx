import { AssignmentDetailModal } from '../assignments/AssignmentDetailModal'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Alert } from '../../components/ui/Alert'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { FilterSelect } from '../../components/ui/FilterBar'
import { Spinner } from '../../components/ui/Spinner'
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon } from '../../components/ui/icons'
import { normalizeApiError } from '../../lib/api'
import type { CalendarEvent, CalendarEventType } from '../../types/panel'
import { cn } from '../../utils/cn'
import { useAuth } from '../auth/useAuth'
import { useClassroomsQuery } from '../classrooms/classrooms.queries'
import { useOrganizationOptions } from '../organizations/organizations.queries'
import { downloadCalendarIcs } from './calendar.api'
import { useCalendarEventsQuery } from './calendar.queries'
import { CalendarEventFormModal } from './CalendarEventFormModal'
import { CalendarSettingsModal } from './CalendarSettingsModal'
import {
  addDays,
  addMonths,
  calendarTypeDots,
  calendarTypeLabels,
  eventsByDay,
  formatDayLong,
  formatEventTime,
  formatMonth,
  monthGridDays,
  monthStart,
  todayInIstanbul,
} from './calendarUtils'
import { MonthGrid } from './MonthGrid'

type Editing = { event: CalendarEvent | null; date: string } | null

/**
 * The institution calendar: exams, assignment deadlines, study sessions,
 * activities, holidays and exam weeks for the whole organization or its
 * classrooms. The month and filters live in the URL.
 */
export function CalendarPage() {
  const { isSuperAdmin } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const today = todayInIstanbul()
  const month = /^\d{4}-\d{2}$/.test(searchParams.get('month') ?? '') ? `${searchParams.get('month')}-01` : monthStart(today)
  const view = searchParams.get('view') === 'list' ? 'list' : 'month'
  const type = searchParams.get('type') ?? ''
  const classroomId = searchParams.get('classroom_id') ?? ''
  const organizationId = searchParams.get('organization_id') ?? ''

  const [editing, setEditing] = useState<Editing>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  // An assignment's due date follows the assignment: it opens the homework, not the event form.
  const [openAssignmentId, setOpenAssignmentId] = useState<number | null>(null)
  const openEvent = (event: CalendarEvent) =>
    event.assignment ? setOpenAssignmentId(event.assignment.id) : setEditing({ event, date: event.starts_at.slice(0, 10) })
  const [exportError, setExportError] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)

  const setParam = (key: string, value: string) =>
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true },
    )

  const params = useMemo(() => {
    const gridDays = monthGridDays(month)

    return {
      from: view === 'month' ? gridDays[0] : month,
      to: view === 'month' ? gridDays[gridDays.length - 1] : addDays(addMonths(month, 1), -1),
      type: type || undefined,
      classroom_id: classroomId || undefined,
      organization_id: organizationId || undefined,
    }
  }, [view, month, type, classroomId, organizationId])

  const { data: events = [], isPending, isError, error, isFetching } = useCalendarEventsQuery(params)
  const { data: organizations = [] } = useOrganizationOptions()
  const { data: classroomData } = useClassroomsQuery({
    page: 1,
    per_page: 100,
    organization_id: organizationId || undefined,
  })
  const classroomOptions = (classroomData?.data ?? []).map((classroom) => ({
    value: classroom.id,
    label: classroom.organization && !organizationId ? `${classroom.name} · ${classroom.organization.name}` : classroom.name,
  }))

  const upcomingExams = events.filter(
    (event) => event.type === 'exam' && event.status === 'scheduled' && event.starts_at.slice(0, 10) >= today,
  ).length

  const exportIcs = async () => {
    setExportError(null)
    setExporting(true)
    try {
      await downloadCalendarIcs(params)
    } catch (caught) {
      setExportError(normalizeApiError(caught).message)
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-slate-500">
          Sınav, ödev teslimi, etüt, etkinlik ve tatiller tek yerde. Bir güne tıklayıp etkinlik ekleyin; aynı güne yığılan sınavlar
          için kurum kurallarınıza göre uyarı alırsınız.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setSettingsOpen(true)}>
            Takvim kuralları
          </Button>
          <Button variant="secondary" onClick={exportIcs} isLoading={exporting}>
            Dışa aktar (.ics)
          </Button>
          <Button leftIcon={<PlusIcon />} onClick={() => setEditing({ event: null, date: today })}>
            Yeni etkinlik
          </Button>
        </div>
      </div>

      {exportError ? <Alert>{exportError}</Alert> : null}

      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" aria-label="Önceki ay" onClick={() => setParam('month', addMonths(month, -1).slice(0, 7))}>
              <ChevronLeftIcon />
            </Button>
            <h2 className="min-w-36 text-center text-base font-semibold capitalize text-slate-900">{formatMonth(month)}</h2>
            <Button variant="secondary" size="sm" aria-label="Sonraki ay" onClick={() => setParam('month', addMonths(month, 1).slice(0, 7))}>
              <ChevronRightIcon />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setParam('month', '')}>
              Bugün
            </Button>
            {isFetching && !isPending ? <Spinner className="size-4 text-brand-600" /> : null}
          </div>

          <div className="flex rounded-lg bg-slate-100 p-0.5 text-sm">
            {(
              [
                ['month', 'Ay'],
                ['list', 'Liste'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setParam('view', value === 'month' ? '' : value)}
                aria-pressed={view === value}
                className={cn('rounded-md px-3 py-1 font-medium', view === value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500')}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {isSuperAdmin ? (
            <FilterSelect
              id="calendar-organization"
              label="Kurum"
              allLabel="Tüm kurumlar"
              value={organizationId}
              onChange={(value) =>
                setSearchParams(
                  (current) => {
                    const next = new URLSearchParams(current)
                    if (value) next.set('organization_id', value)
                    else next.delete('organization_id')
                    next.delete('classroom_id')
                    return next
                  },
                  { replace: true },
                )
              }
              options={[{ value: 'none', label: 'Bağımsız eğitimciler' }, ...organizations.map((item) => ({ value: item.id, label: item.name }))]}
            />
          ) : null}
          <FilterSelect
            id="calendar-classroom"
            label="Sınıf"
            allLabel="Tüm sınıflar"
            value={classroomId}
            onChange={(value) => setParam('classroom_id', value)}
            options={classroomOptions}
          />
          <FilterSelect
            id="calendar-type"
            label="Tür"
            allLabel="Tüm türler"
            value={type}
            onChange={(value) => setParam('type', value)}
            options={(Object.keys(calendarTypeLabels) as CalendarEventType[]).map((value) => ({ value, label: calendarTypeLabels[value] }))}
          />
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            {(Object.keys(calendarTypeLabels) as CalendarEventType[]).map((value) => (
              <span key={value} className="inline-flex items-center gap-1">
                <span className={cn('size-2 rounded-full', calendarTypeDots[value])} />
                {calendarTypeLabels[value]}
              </span>
            ))}
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {isError ? (
          <div className="p-4">
            <Alert>{normalizeApiError(error).message}</Alert>
          </div>
        ) : isPending ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
            <Spinner className="size-5 text-brand-600" /> Takvim yükleniyor…
          </div>
        ) : view === 'month' ? (
          <MonthGrid
            month={month}
            today={today}
            events={events}
            onDayClick={(day) => setEditing({ event: null, date: day })}
            onEventClick={openEvent}
          />
        ) : (
          <EventList events={events} onEventClick={openEvent} />
        )}
      </Card>

      {!isPending && upcomingExams > 0 ? (
        <p className="text-xs text-slate-500">Bu görünümde planlı {upcomingExams} sınav var.</p>
      ) : null}

      {editing ? (
        <CalendarEventFormModal event={editing.event} initialDate={editing.date} onClose={() => setEditing(null)} />
      ) : null}
      {settingsOpen ? <CalendarSettingsModal onClose={() => setSettingsOpen(false)} /> : null}
      {openAssignmentId !== null ? (
        <AssignmentDetailModal assignmentId={openAssignmentId} onClose={() => setOpenAssignmentId(null)} />
      ) : null}
    </div>
  )
}

function EventList({ events, onEventClick }: { events: CalendarEvent[]; onEventClick: (event: CalendarEvent) => void }) {
  const days = [...eventsByDay(events).entries()].sort(([a], [b]) => a.localeCompare(b))

  if (days.length === 0) {
    return <EmptyState title="Bu ay etkinlik yok" description="Yeni etkinlik ekleyerek başlayın." />
  }

  return (
    <div className="divide-y divide-slate-100">
      {days.map(([day, dayEvents]) => (
        <section key={day} className="px-4 py-3">
          <h3 className="mb-2 text-sm font-semibold capitalize text-slate-900">{formatDayLong(day)}</h3>
          <ul className="space-y-2">
            {dayEvents.map((event) => (
              <li key={`${event.id}-${day}`}>
                <button
                  type="button"
                  onClick={() => onEventClick(event)}
                  className="flex w-full items-start gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-slate-50"
                >
                  <span className={cn('mt-1.5 size-2.5 shrink-0 rounded-full', calendarTypeDots[event.type])} />
                  <span className="w-28 shrink-0 text-xs tabular-nums text-slate-500">{formatEventTime(event)}</span>
                  <span className="min-w-0 flex-1">
                    <span className={cn('block text-sm font-medium text-slate-900', event.status === 'cancelled' && 'line-through opacity-60')}>
                      {event.title}
                    </span>
                    <span className="mt-0.5 flex flex-wrap gap-1">
                      <Badge>{event.type_label}</Badge>
                      {event.scope === 'organization' ? (
                        <Badge tone="brand">Tüm kurum</Badge>
                      ) : event.scope === 'students' ? (
                        <Badge tone="warning">Ödev · {event.created_by?.name ?? 'Eğitimci'}</Badge>
                      ) : (
                        event.classrooms.map((classroom) => <Badge key={classroom.id}>{classroom.name}</Badge>)
                      )}
                      {event.status === 'cancelled' ? <Badge tone="danger">İptal</Badge> : null}
                      {event.subject ? <Badge tone="success">{event.subject.name}</Badge> : null}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
