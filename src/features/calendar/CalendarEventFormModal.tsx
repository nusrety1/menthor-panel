import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { CheckList, type CheckListItem } from '../../components/ui/CheckList'
import { Input } from '../../components/ui/Input'
import { Modal } from '../../components/ui/Modal'
import { Select } from '../../components/ui/Select'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { normalizeApiError } from '../../lib/api'
import type {
  CalendarEvent,
  CalendarEventPayload,
  CalendarEventStatus,
  CalendarEventType,
  CalendarScope,
  CalendarWarning,
} from '../../types/panel'
import { cn } from '../../utils/cn'
import { useAuth } from '../auth/useAuth'
import { useClassroomOptions } from '../classrooms/classrooms.queries'
import { useOrganizationOptions, useSubjectOptions } from '../organizations/organizations.queries'
import { checkCalendarEvent } from './calendar.api'
import { useDeleteCalendarEventMutation, useSaveCalendarEventMutation } from './calendar.queries'
import { calendarTypeLabels, formatDayLong, istanbulParts } from './calendarUtils'

type FieldErrors = Partial<Record<string, string>>

/** Tatil ve sınav haftası genelde birden fazla günü kapsar: tüm gün olarak başlar. */
const ALL_DAY_TYPES: CalendarEventType[] = ['holiday', 'exam_week']

/**
 * Etkinlik formu, sade akış:
 * 1. Tarih (takvimde tıklanan gün) ve saat aralığı, etkinlik türü
 * 2. Etkinlik adı
 * 3. Etkilenecek sınıflar (ya da tüm kurum)
 * 4. Sınavsa ders
 * Çakışma ve sınav yükü uyarıları kurum kurallarına göre canlı kontrol edilir; kaydı engellemez.
 */
export function CalendarEventFormModal({
  event,
  initialDate,
  onClose,
}: {
  event: CalendarEvent | null
  /** Takvimde tıklanan gün (yeni etkinlik için). */
  initialDate: string
  onClose: () => void
}) {
  const isCreate = event === null
  const readOnly = event !== null && !event.can_edit
  const { isSuperAdmin, user } = useAuth()
  const lockedOrganization = isSuperAdmin ? null : (user?.organization ?? null)
  const { data: organizations = [] } = useOrganizationOptions()

  const start = event ? istanbulParts(event.starts_at) : { date: initialDate, time: '09:00' }
  const end = event?.ends_at ? istanbulParts(event.ends_at) : { date: start.date, time: event ? start.time : '09:40' }

  const [date, setDate] = useState(start.date)
  const [allDay, setAllDay] = useState(event?.all_day ?? false)
  const [startTime, setStartTime] = useState(start.time)
  const [endTime, setEndTime] = useState(end.time)
  const [endDate, setEndDate] = useState(end.date)
  const [type, setType] = useState<CalendarEventType>(event?.type ?? 'exam')
  const [title, setTitle] = useState(event?.title ?? '')
  const [organizationValue, setOrganizationValue] = useState<string>(() => {
    if (event) return event.organization ? String(event.organization.id) : ''
    return lockedOrganization ? String(lockedOrganization.id) : ''
  })
  const [scope, setScope] = useState<CalendarScope>(event?.scope ?? 'classrooms')
  const [classroomIds, setClassroomIds] = useState<number[]>(() => event?.classrooms.map((item) => item.id) ?? [])
  const [subjectId, setSubjectId] = useState<number | null>(event?.subject?.id ?? null)
  const [status, setStatus] = useState<CalendarEventStatus>(event?.status ?? 'scheduled')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [warnings, setWarnings] = useState<CalendarWarning[]>([])

  const organizationId = organizationValue === '' ? null : Number(organizationValue)
  const { data: classrooms = [], isPending: classroomsLoading } = useClassroomOptions(organizationId)
  // Sınavın dersi, etkinliğin kurumunun verdiği derslerden seçilir.
  const { data: subjects = [] } = useSubjectOptions(organizationId)
  const save = useSaveCalendarEventMutation()
  const remove = useDeleteCalendarEventMutation()

  const classroomItems: CheckListItem[] = useMemo(
    () => classrooms.map((classroom) => ({ id: classroom.id, title: classroom.name, subtitle: `${classroom.students_count ?? 0} öğrenci` })),
    [classrooms],
  )

  const isExam = type === 'exam'
  const payload: CalendarEventPayload = useMemo(
    () => ({
      type,
      title: title.trim(),
      // Açıklama formda yok; düzenlenen etkinliğin mevcut açıklaması korunur.
      description: event?.description ?? null,
      all_day: allDay,
      starts_at: allDay ? date : `${date}T${startTime}`,
      ends_at: allDay ? (endDate < date ? date : endDate) : `${date}T${endTime}`,
      scope,
      classroom_ids: scope === 'classrooms' ? classroomIds : [],
      subject_id: isExam ? subjectId : null,
      topic_ids: [],
      status,
      organization_id: organizationId,
      event_id: event?.id ?? null,
    }),
    [type, title, event?.description, allDay, date, startTime, endDate, endTime, scope, classroomIds, isExam, subjectId, status, organizationId, event?.id],
  )

  // Uyarılar form değiştikçe (kısa bir beklemeyle) sunucudaki kurum kurallarına göre kontrol edilir.
  const debouncedPayload = useDebouncedValue(payload, 400)
  const canCheck =
    !readOnly &&
    debouncedPayload.starts_at.length >= 10 &&
    (debouncedPayload.scope === 'organization' ? organizationId !== null : debouncedPayload.classroom_ids.length > 0)
  const visibleWarnings = canCheck ? warnings : []

  useEffect(() => {
    if (!canCheck) return

    let active = true
    checkCalendarEvent({ ...debouncedPayload, title: debouncedPayload.title || 'Taslak' })
      .then((result) => active && setWarnings(result))
      .catch(() => active && setWarnings([]))

    return () => {
      active = false
    }
  }, [debouncedPayload, canCheck])

  const changeType = (value: CalendarEventType) => {
    setType(value)
    if (isCreate) setAllDay(ALL_DAY_TYPES.includes(value))
  }

  const changeOrganization = (value: string) => {
    setOrganizationValue(value)
    setClassroomIds([])
    if (value === '') setScope('classrooms')
  }

  const onSubmit = async (submitEvent: FormEvent) => {
    submitEvent.preventDefault()
    setFormError(null)

    const nextErrors: FieldErrors = {}
    if (!date) nextErrors.date = 'Tarih seçin.'
    if (!allDay && endTime <= startTime) nextErrors.time = 'Bitiş saati başlangıçtan sonra olmalı.'
    if (payload.title === '') nextErrors.title = 'Etkinlik adı zorunludur.'
    if (scope === 'classrooms' && classroomIds.length === 0) nextErrors.classroom_ids = 'En az bir sınıf seçin.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    try {
      await save.mutateAsync({ eventId: event?.id ?? null, payload })
      onClose()
    } catch (error) {
      const normalized = normalizeApiError(error)
      setFormError(normalized.message)
      setErrors(Object.fromEntries(Object.entries(normalized.fieldErrors).map(([key, value]) => [key.replace(/\.\d+$/, ''), value[0]])))
    }
  }

  const onDelete = async () => {
    if (!event || !window.confirm(`“${event.title}” silinsin mi? Bu işlem geri alınamaz; ertelemek için durumu “İptal edildi” yapabilirsiniz.`)) {
      return
    }

    try {
      await remove.mutateAsync(event.id)
      onClose()
    } catch (error) {
      setFormError(normalizeApiError(error).message)
    }
  }

  const isBusy = save.isPending || remove.isPending
  const organizationName =
    event?.organization?.name ?? lockedOrganization?.name ?? organizations.find((item) => item.id === organizationId)?.name ?? null
  const stepTitle = 'mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500'

  return (
    <Modal
      onClose={onClose}
      title={isCreate ? 'Yeni etkinlik' : readOnly ? event.title : 'Etkinliği düzenle'}
      description={date ? `${formatDayLong(date)} · Türkiye saati` : 'Türkiye saati'}
      size="lg"
    >
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {formError ? <Alert>{formError}</Alert> : null}

        <fieldset disabled={readOnly || isBusy} className="space-y-5">
          {/* 1. Tarih, saat aralığı ve tür */}
          <section>
            <p className={stepTitle}>1 · Tarih ve saat</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="col-span-2 sm:col-span-1">
                <Input id="event-date" type="date" label="Tarih" value={date} onChange={(changeEvent) => setDate(changeEvent.target.value)} error={errors.date} />
              </div>
              {allDay ? (
                <div className="col-span-2 sm:col-span-1">
                  <Input
                    id="event-end-date"
                    type="date"
                    label="Bitiş günü"
                    min={date}
                    value={endDate < date ? date : endDate}
                    onChange={(changeEvent) => setEndDate(changeEvent.target.value)}
                  />
                </div>
              ) : (
                <>
                  <Input id="event-start-time" type="time" label="Başlangıç" value={startTime} onChange={(changeEvent) => setStartTime(changeEvent.target.value)} />
                  <Input id="event-end-time" type="time" label="Bitiş" value={endTime} onChange={(changeEvent) => setEndTime(changeEvent.target.value)} error={errors.time} />
                </>
              )}
              <div className="col-span-2 sm:col-span-1">
                <Select id="event-type" label="Tür" value={type} onChange={(changeEvent) => changeType(changeEvent.target.value as CalendarEventType)}>
                  {(Object.keys(calendarTypeLabels) as CalendarEventType[]).map((value) => (
                    <option key={value} value={value}>
                      {calendarTypeLabels[value]}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <label className="mt-2 inline-flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={allDay} onChange={(changeEvent) => setAllDay(changeEvent.target.checked)} />
              Tüm gün (birden fazla gün de seçilebilir)
            </label>
          </section>

          {/* 2. Etkinlik adı */}
          <section>
            <p className={stepTitle}>2 · Etkinlik adı</p>
            <Input
              id="event-title"
              aria-label="Etkinlik adı"
              maxLength={200}
              placeholder={isExam ? 'Örn. Matematik 1. Yazılı' : 'Örn. Bilim fuarı'}
              value={title}
              onChange={(changeEvent) => setTitle(changeEvent.target.value)}
              error={errors.title}
            />
          </section>

          {/* 3. Etkilenecek sınıflar */}
          <section className="space-y-3">
            <p className={stepTitle}>3 · Etkilenecek sınıflar</p>
            {isSuperAdmin && isCreate ? (
              <Select id="event-organization" label="Kurum" value={organizationValue} onChange={(changeEvent) => changeOrganization(changeEvent.target.value)}>
                <option value="">Bağımsız eğitimci grupları</option>
                {organizations.map((organization) => (
                  <option key={organization.id} value={organization.id}>
                    {organization.name}
                  </option>
                ))}
              </Select>
            ) : organizationName && isSuperAdmin ? (
              <p className="text-sm text-slate-500">Kurum: {organizationName}</p>
            ) : null}

            {organizationId !== null ? (
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['classrooms', 'Seçili sınıflar'],
                    ['organization', 'Tüm kurum'],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setScope(value)}
                    aria-pressed={scope === value}
                    className={cn(
                      'rounded-full px-3 py-1 text-sm font-medium ring-1 ring-inset transition-colors',
                      scope === value ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-600 ring-slate-300 hover:bg-slate-50',
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            ) : null}
            {errors.scope ? <p className="text-sm text-rose-600">{errors.scope}</p> : null}

            {scope === 'classrooms' ? (
              <CheckList
                id="event-classrooms"
                label="Sınıflar"
                items={classroomItems}
                selected={classroomIds}
                onChange={setClassroomIds}
                searchPlaceholder="Sınıf ara"
                emptyText={organizationId === null ? 'Bağımsız eğitimcilere ait sınıf yok.' : 'Bu kurumda sınıf yok.'}
                isLoading={classroomsLoading}
                error={errors.classroom_ids}
                maxHeightClass="max-h-48"
              />
            ) : (
              <p className="rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800">Kurumdaki tüm sınıfların takviminde görünür.</p>
            )}
          </section>

          {/* 4. Sınavsa ders */}
          {isExam ? (
            <section>
              <p className={stepTitle}>4 · Ders</p>
              <Select
                id="event-subject"
                aria-label="Ders"
                value={subjectId === null ? '' : String(subjectId)}
                onChange={(changeEvent) => setSubjectId(changeEvent.target.value === '' ? null : Number(changeEvent.target.value))}
              >
                <option value="">Ders seçin</option>
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))}
              </Select>
            </section>
          ) : null}

          {!isCreate ? (
            <Select id="event-status" label="Durum" value={status} onChange={(changeEvent) => setStatus(changeEvent.target.value as CalendarEventStatus)}>
              <option value="scheduled">Planlandı</option>
              <option value="cancelled">İptal edildi</option>
            </Select>
          ) : null}
        </fieldset>

        {visibleWarnings.length > 0 ? (
          <div role="status" className="space-y-1.5 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-inset ring-amber-200">
            <p className="font-semibold">Dikkat: kurum kurallarına göre</p>
            <ul className="list-disc space-y-1 pl-5">
              {visibleWarnings.map((warning, index) => (
                <li key={`${warning.code}-${index}`}>{warning.message}</li>
              ))}
            </ul>
            <p className="text-xs text-amber-800">Kaydetmeyi engellemez; uygunsa tarihi değiştirmeyi düşünün.</p>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
          <div>
            {!isCreate && !readOnly ? (
              <Button variant="ghost" className="text-rose-600 hover:bg-rose-50 hover:text-rose-700" onClick={onDelete} disabled={isBusy}>
                Sil
              </Button>
            ) : null}
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={onClose} disabled={isBusy}>
              {readOnly ? 'Kapat' : 'Vazgeç'}
            </Button>
            {!readOnly ? (
              <Button type="submit" isLoading={save.isPending} disabled={isBusy}>
                {isCreate ? 'Etkinliği ekle' : 'Kaydet'}
              </Button>
            ) : null}
          </div>
        </div>
      </form>
    </Modal>
  )
}
