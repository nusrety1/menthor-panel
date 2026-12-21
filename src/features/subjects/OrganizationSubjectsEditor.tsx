import { useMemo, useState } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { SearchInput } from '../../components/ui/SearchInput'
import { Spinner } from '../../components/ui/Spinner'
import { normalizeApiError } from '../../lib/api'
import type { OrganizationSubjects, PanelSubjectAdmin } from '../../types/panel'
import { cn } from '../../utils/cn'
import { subjectPresets } from '../organizations/subjectPresets'
import { useOrganizationSubjectsQuery, useSubjectCatalogQuery, useUpdateOrganizationSubjectsMutation } from './subjects.queries'

const normalize = (value: string) =>
  value
    .toLocaleLowerCase('tr')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i')

/**
 * Picks the subjects an organization teaches from the active main subjects.
 * Its educators can only teach these, and its users only see these in the
 * panel and the app. `organizationId` null: the administrator's own organization.
 */
export function OrganizationSubjectsEditor({ organizationId }: { organizationId: number | null }) {
  const current = useOrganizationSubjectsQuery(organizationId)
  const catalog = useSubjectCatalogQuery()

  if (current.isPending || catalog.isPending) {
    return (
      <Card className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
        <Spinner className="size-5 text-brand-600" /> Dersler yükleniyor…
      </Card>
    )
  }

  if (current.isError || catalog.isError) {
    return <Alert>{normalizeApiError(current.error ?? catalog.error).message}</Alert>
  }

  // Başka bir kurum seçilince düzenleyici sıfırdan kurulur.
  return (
    <Editor
      key={current.data.organization.id}
      current={current.data}
      subjects={catalog.data.filter((subject) => subject.is_active || current.data.subject_ids.includes(subject.id))}
      organizationId={organizationId}
    />
  )
}

function Editor({
  current,
  subjects,
  organizationId,
}: {
  current: OrganizationSubjects
  subjects: PanelSubjectAdmin[]
  organizationId: number | null
}) {
  const mutation = useUpdateOrganizationSubjectsMutation()
  const [selected, setSelected] = useState<Set<number>>(() => new Set(current.subject_ids))
  const [search, setSearch] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const usage = useMemo(() => new Map(current.usage.map((item) => [item.subject_id, item.masters_count])), [current.usage])
  const bySlug = useMemo(() => new Map(subjects.map((subject) => [subject.slug, subject.id])), [subjects])
  const visible = subjects.filter((subject) => normalize(subject.name).includes(normalize(search.trim())))

  const initial = new Set(current.subject_ids)
  const added = [...selected].filter((id) => !initial.has(id))
  const removed = current.subject_ids.filter((id) => !selected.has(id))
  const removedInUse = removed
    .filter((id) => (usage.get(id) ?? 0) > 0)
    .map((id) => `${subjects.find((subject) => subject.id === id)?.name ?? 'Ders'} (${usage.get(id)} eğitimci)`)
  const isDirty = added.length > 0 || removed.length > 0

  const toggle = (id: number) => {
    setSaved(false)
    setSelected((value) => {
      const next = new Set(value)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const applyPreset = (slugs: string[]) => {
    setSaved(false)
    setSelected((value) => {
      const next = new Set(value)
      for (const slug of slugs) {
        const id = bySlug.get(slug)
        if (id !== undefined) next.add(id)
      }
      return next
    })
  }

  const save = async () => {
    setError(null)

    if (selected.size === 0) {
      setError('Kurumun verdiği en az bir dersi seçin.')
      return
    }

    try {
      await mutation.mutateAsync({ organizationId, subjectIds: [...selected] })
      setSaved(true)
    } catch (caught) {
      setError(normalizeApiError(caught).message)
    }
  }

  return (
    <Card className="space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">{current.organization.name} · verilen dersler</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Kurumun eğitimcileri yalnızca bu derslerden branş seçebilir. Kurumun öğrencileri ve eğitimcileri panelde ve uygulamada
            yalnızca bu dersleri görür.
          </p>
        </div>
        <Badge tone="brand">{selected.size} ders seçili</Badge>
      </div>

      {!current.configured ? (
        <Alert tone="info">
          Bu kurum için henüz ders seçilmemiş; şu an tüm dersleri kullanabiliyor. Kaydettiğinizde seçtiğiniz derslerle sınırlanır.
        </Alert>
      ) : null}

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-medium text-slate-500">Hazır setler:</span>
        {subjectPresets.map((preset) => (
          <button
            key={preset.key}
            type="button"
            title={preset.description}
            onClick={() => applyPreset(preset.slugs)}
            className="rounded-full bg-white px-3 py-1 text-xs font-medium text-brand-700 ring-1 ring-brand-200 ring-inset hover:bg-brand-50"
          >
            + {preset.label}
          </button>
        ))}
      </div>

      <SearchInput id="organization-subject-search" placeholder="Ders ara" value={search} onChange={setSearch} />

      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map((subject) => {
          const isOn = selected.has(subject.id)
          const masters = usage.get(subject.id) ?? 0

          return (
            <li key={subject.id}>
              <button
                type="button"
                aria-pressed={isOn}
                onClick={() => toggle(subject.id)}
                className={cn(
                  'flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left ring-1 ring-inset transition-colors',
                  isOn ? 'bg-brand-50 ring-brand-300' : 'bg-white ring-slate-200 hover:bg-slate-50',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border text-[10px] font-bold',
                    isOn ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 bg-white text-transparent',
                  )}
                >
                  ✓
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-slate-900">{subject.name}</span>
                  <span className="block text-xs text-slate-500">
                    {[
                      subject.active_topics_count != null ? `${subject.active_topics_count} konu` : null,
                      masters > 0 ? `${masters} eğitimci veriyor` : null,
                      subject.is_active ? null : 'pasif ders',
                    ]
                      .filter(Boolean)
                      .join(' · ') || '—'}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
        {visible.length === 0 ? <li className="text-sm text-slate-500">Ders bulunamadı.</li> : null}
      </ul>

      {removedInUse.length > 0 ? (
        <Alert tone="info">Kaldırdığınız şu dersler eğitimcilerin branşlarından da kaldırılacak: {removedInUse.join(', ')}.</Alert>
      ) : null}
      {error ? <Alert>{error}</Alert> : null}

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
        {saved && !isDirty ? <span className="text-sm text-emerald-700">Kaydedildi.</span> : null}
        {isDirty ? (
          <span className="text-sm text-slate-500">
            {added.length > 0 ? `${added.length} eklenecek` : ''}
            {added.length > 0 && removed.length > 0 ? ' · ' : ''}
            {removed.length > 0 ? `${removed.length} çıkarılacak` : ''}
          </span>
        ) : null}
        <Button variant="secondary" disabled={!isDirty || mutation.isPending} onClick={() => setSelected(new Set(current.subject_ids))}>
          Geri al
        </Button>
        <Button onClick={save} isLoading={mutation.isPending} disabled={!isDirty}>
          Kaydet
        </Button>
      </div>
    </Card>
  )
}
