import { useEffect, useState, type FormEvent } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Modal } from '../../components/ui/Modal'
import { Select } from '../../components/ui/Select'
import { Spinner } from '../../components/ui/Spinner'
import { normalizeApiError } from '../../lib/api'
import { useAuth } from '../auth/useAuth'
import { useOrganizationOptions } from '../organizations/organizations.queries'
import { useCalendarSettingsQuery, useUpdateCalendarSettingsMutation } from './calendar.queries'

const toField = (value: number | null) => (value === null ? '' : String(value))
const toValue = (value: string) => (value.trim() === '' ? null : Number(value))

/**
 * The institution's calendar rules. They are settings rather than code
 * because the regulation changes; warnings never block saving.
 */
export function CalendarSettingsModal({ onClose }: { onClose: () => void }) {
  const { isSuperAdmin, user } = useAuth()
  const { data: organizations = [] } = useOrganizationOptions()
  const [organizationId, setOrganizationId] = useState<number | null>(
    isSuperAdmin ? null : (user?.organization?.id ?? null),
  )
  const settingsQuery = useCalendarSettingsQuery(organizationId, organizationId !== null)
  const mutation = useUpdateCalendarSettingsMutation()

  const [perDay, setPerDay] = useState('')
  const [perWeek, setPerWeek] = useState('')
  const [warnOverlap, setWarnOverlap] = useState(true)
  const [warnHoliday, setWarnHoliday] = useState(true)
  const [formError, setFormError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const settings = settingsQuery.data?.settings

  useEffect(() => {
    if (!settings) return
    setPerDay(toField(settings.max_exams_per_day))
    setPerWeek(toField(settings.max_exams_per_week))
    setWarnOverlap(settings.warn_time_overlap)
    setWarnHoliday(settings.warn_on_holiday)
  }, [settings])

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)
    setSaved(false)

    try {
      await mutation.mutateAsync({
        organizationId,
        values: {
          max_exams_per_day: toValue(perDay),
          max_exams_per_week: toValue(perWeek),
          warn_time_overlap: warnOverlap,
          warn_on_holiday: warnHoliday,
        },
      })
      setSaved(true)
    } catch (error) {
      setFormError(normalizeApiError(error).message)
    }
  }

  return (
    <Modal onClose={onClose} title="Takvim kuralları" description="Çakışma ve sınav yükü uyarıları bu kurallara göre yapılır.">
      <div className="space-y-4">
        {isSuperAdmin ? (
          <Select
            id="calendar-settings-organization"
            label="Kurum"
            value={organizationId === null ? '' : String(organizationId)}
            onChange={(event) => {
              setSaved(false)
              setOrganizationId(event.target.value === '' ? null : Number(event.target.value))
            }}
          >
            <option value="">Kurum seçin</option>
            {organizations.map((organization) => (
              <option key={organization.id} value={organization.id}>
                {organization.name}
              </option>
            ))}
          </Select>
        ) : null}

        {organizationId === null ? (
          <p className="text-sm text-slate-500">
            Kuralları görmek için bir kurum seçin. Bağımsız eğitimciler varsayılan kuralları kullanır (günde en fazla 2 sınav).
          </p>
        ) : settingsQuery.isPending ? (
          <div className="flex items-center gap-2 py-6 text-sm text-slate-500">
            <Spinner className="size-4" /> Kurallar yükleniyor…
          </div>
        ) : (
          <form onSubmit={onSubmit} noValidate className="space-y-4">
            {formError ? <Alert>{formError}</Alert> : null}
            {saved ? <Alert tone="info">Kurallar kaydedildi.</Alert> : null}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                id="calendar-per-day"
                type="number"
                min={1}
                max={10}
                label="Bir sınıfa günde en fazla sınav"
                placeholder="Sınırsız"
                value={perDay}
                onChange={(event) => setPerDay(event.target.value)}
              />
              <Input
                id="calendar-per-week"
                type="number"
                min={1}
                max={50}
                label="Bir sınıfa haftada en fazla sınav"
                placeholder="Sınırsız"
                value={perWeek}
                onChange={(event) => setPerWeek(event.target.value)}
              />
            </div>
            <label className="flex items-start gap-2 text-sm text-slate-700">
              <input type="checkbox" className="mt-0.5" checked={warnOverlap} onChange={(event) => setWarnOverlap(event.target.checked)} />
              Aynı sınıfın aynı saatteki etkinlikleri için uyar
            </label>
            <label className="flex items-start gap-2 text-sm text-slate-700">
              <input type="checkbox" className="mt-0.5" checked={warnHoliday} onChange={(event) => setWarnHoliday(event.target.checked)} />
              Tatil gününe denk gelen etkinlikler için uyar
            </label>
            <p className="text-xs text-slate-500">
              Boş bırakılan sınır uygulanmaz. Uyarılar kaydı engellemez; öğretmen tarihi değiştirip değiştirmemeye kendisi karar verir.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={onClose}>
                Kapat
              </Button>
              <Button type="submit" isLoading={mutation.isPending}>
                Kaydet
              </Button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  )
}
