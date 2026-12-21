import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '../../components/ui/Alert'
import { Badge } from '../../components/ui/Badge'
import { CheckList, type CheckListItem } from '../../components/ui/CheckList'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FilterBar } from '../../components/ui/FilterBar'
import { Input } from '../../components/ui/Input'
import { ListStatus } from '../../components/ui/ListStatus'
import { Modal } from '../../components/ui/Modal'
import { Pagination } from '../../components/ui/Pagination'
import { SearchInput } from '../../components/ui/SearchInput'
import { TableWrapper, Td, Th } from '../../components/ui/Table'
import { PlusIcon } from '../../components/ui/icons'
import { useUrlFilters } from '../../hooks/useUrlFilters'
import { normalizeApiError } from '../../lib/api'
import type { PanelOrganization } from '../../types/panel'
import { formatDate, formatNumber } from '../../utils/format'
import {
  useOrganizationDetailQuery,
  useOrganizationsQuery,
  useSaveOrganizationMutation,
  useSubjectOptions,
} from './organizations.queries'
import { subjectPresets } from './subjectPresets'

const NO_FILTERS = [] as const

export function OrganizationListPage() {
  const filters = useUrlFilters(NO_FILTERS)
  const [editing, setEditing] = useState<PanelOrganization | null | 'new'>(null)

  const params = useMemo(
    () => ({ page: filters.page, per_page: filters.perPage, search: filters.search }),
    [filters.page, filters.perPage, filters.search],
  )
  const { data, isPending, isError, error } = useOrganizationsQuery(params)
  const organizations = data?.data ?? []
  const paginate = data?.meta?.paginate

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          Kurumlar (okul, dershane…) eğitimcileri ve öğrencileri bir arada toplar. Bir kuruma bağlı eğitimcinin
          oluşturduğu her şey o kurumda kalır.
        </p>
        <Button leftIcon={<PlusIcon />} onClick={() => setEditing('new')}>
          Yeni kurum
        </Button>
      </div>

      <FilterBar
        hasFilters={filters.hasFilters}
        onClear={filters.clear}
        perPage={filters.perPage}
        onPerPageChange={(value) => filters.setParam('per_page', value)}
      >
        <SearchInput
          id="organization-search"
          placeholder="Kurum ara"
          value={filters.searchInput}
          onChange={filters.setSearchInput}
        />
      </FilterBar>

      <Card>
        <ListStatus
          isPending={isPending}
          isError={isError}
          error={error}
          isEmpty={organizations.length === 0}
          loadingLabel="Kurumlar yükleniyor…"
          emptyTitle="Kurum bulunamadı"
          emptyDescription="Henüz kurum eklenmemiş."
        >
          <TableWrapper>
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <Th>Kurum</Th>
                  <Th>Dersler</Th>
                  <Th className="text-right">Eğitimci</Th>
                  <Th className="text-right">Öğrenci hesabı</Th>
                  <Th className="text-right">Listedeki öğrenci</Th>
                  <Th>Oluşturulma</Th>
                  <Th />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {organizations.map((organization) => (
                  <tr key={organization.id} className="transition-colors hover:bg-slate-50">
                    <Td>
                      <p className="font-medium text-slate-900">{organization.name}</p>
                      <p className="text-xs text-slate-500">{organization.slug}</p>
                    </Td>
                    <Td>
                      <SubjectSummary subjects={organization.subjects ?? []} />
                    </Td>
                    <Td className="text-right tabular-nums">
                      <Link to={`/masters?organization_id=${organization.id}`} className="text-brand-700 hover:text-brand-800">
                        {formatNumber(organization.masters_count)}
                      </Link>
                    </Td>
                    <Td className="text-right tabular-nums">
                      <Link to={`/students?organization_id=${organization.id}`} className="text-brand-700 hover:text-brand-800">
                        {formatNumber(organization.users_count)}
                      </Link>
                    </Td>
                    <Td className="text-right tabular-nums">{formatNumber(organization.students_count)}</Td>
                    <Td className="whitespace-nowrap text-slate-500">{formatDate(organization.created_at)}</Td>
                    <Td className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => setEditing(organization)}>
                        Düzenle
                      </Button>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrapper>
          {paginate ? <Pagination meta={paginate} onPageChange={filters.setPage} /> : null}
        </ListStatus>
      </Card>

      {editing !== null ? (
        <OrganizationFormModal organization={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
      ) : null}
    </div>
  )
}

/** The organization's subjects in the list: a few names, or a warning when none are set. */
function SubjectSummary({ subjects }: { subjects: { id: number; name: string }[] }) {
  if (subjects.length === 0) {
    return <Badge tone="warning">Ders seçilmemiş · tüm dersler</Badge>
  }

  const shown = subjects.slice(0, 3)

  return (
    <div className="flex max-w-72 flex-wrap gap-1">
      {shown.map((subject) => (
        <Badge key={subject.id}>{subject.name}</Badge>
      ))}
      {subjects.length > shown.length ? <Badge tone="brand">+{subjects.length - shown.length}</Badge> : null}
    </div>
  )
}

function OrganizationFormModal({
  organization,
  onClose,
}: {
  organization: PanelOrganization | null
  onClose: () => void
}) {
  const mutation = useSaveOrganizationMutation()
  const { data: allSubjects = [], isPending: subjectsLoading } = useSubjectOptions()
  // Düzenlemede hangi dersi kaç eğitimcinin verdiği (ders çıkarılırken uyarı için).
  const { data: detail } = useOrganizationDetailQuery(organization?.id ?? null)
  const [name, setName] = useState(organization?.name ?? '')
  const [slug, setSlug] = useState(organization?.slug ?? '')
  const [subjectIds, setSubjectIds] = useState<number[]>(() => organization?.subjects?.map((subject) => subject.id) ?? [])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)

  // Yalnızca aktif dersler seçilebilir; kurumun zaten verdiği pasif bir ders listede kalır.
  const subjectItems: CheckListItem[] = useMemo(
    () =>
      allSubjects
        .filter((subject) => subject.is_active !== false || subjectIds.includes(subject.id))
        .map((subject) => ({ id: subject.id, title: subject.name, keywords: subject.slug })),
    [allSubjects, subjectIds],
  )

  const bySlug = useMemo(() => new Map(allSubjects.map((subject) => [subject.slug, subject.id])), [allSubjects])

  const applyPreset = (slugs: string[]) => {
    const ids = slugs.map((presetSlug) => bySlug.get(presetSlug)).filter((id): id is number => id !== undefined)
    setSubjectIds((current) => [...new Set([...current, ...ids])])
    setErrors((current) => ({ ...current, subject_ids: '' }))
  }

  // Kaldırılan ve eğitimcilerin verdiği dersler: kayıtta eğitimcilerden de kaldırılır.
  const removedInUse = useMemo(() => {
    const kept = new Set(subjectIds)
    const names = new Map(allSubjects.map((subject) => [subject.id, subject.name]))

    return (detail?.subject_usage ?? [])
      .filter((usage) => !kept.has(usage.subject_id) && usage.masters_count > 0)
      .map((usage) => `${names.get(usage.subject_id) ?? 'Ders'} (${usage.masters_count} eğitimci)`)
  }, [detail?.subject_usage, subjectIds, allSubjects])

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)

    const nextErrors: Record<string, string> = {}
    if (name.trim().length < 2) nextErrors.name = 'Kurum adı en az 2 karakter olmalıdır.'
    if (subjectIds.length === 0) nextErrors.subject_ids = 'Kurumun verdiği en az bir dersi seçin.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    try {
      await mutation.mutateAsync({
        organizationId: organization?.id ?? null,
        payload: { name: name.trim(), slug: slug.trim() === '' ? null : slug.trim(), subject_ids: subjectIds },
      })
      onClose()
    } catch (error) {
      const normalized = normalizeApiError(error)
      setFormError(normalized.message)
      setErrors(
        Object.fromEntries(Object.entries(normalized.fieldErrors).map(([key, value]) => [key.replace(/\.\d+$/, ''), value[0]])),
      )
    }
  }

  return (
    <Modal onClose={onClose} title={organization ? 'Kurumu düzenle' : 'Yeni kurum'} size="lg">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError ? <Alert>{formError}</Alert> : null}
        <Input id="organization-name" label="Kurum adı" value={name} onChange={(event) => setName(event.target.value)} error={errors.name} />
        <Input
          id="organization-slug"
          label="Kısa ad (slug, isteğe bağlı)"
          placeholder="Boş bırakılırsa addan üretilir"
          value={slug}
          onChange={(event) => setSlug(event.target.value)}
          error={errors.slug}
        />

        <div className="space-y-2">
          <div>
            <p className="text-sm font-medium text-slate-700">Kurumun verdiği dersler</p>
            <p className="text-xs text-slate-500">
              Eğitimciler yalnızca bu derslerden branş seçebilir; panelde ve uygulamada kurumun kullanıcılarına yalnızca bu dersler
              listelenir. Hazır setler seçime ekler, sonra tek tek düzenleyebilirsiniz.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {subjectPresets.map((preset) => (
              <button
                key={preset.key}
                type="button"
                title={preset.description}
                onClick={() => applyPreset(preset.slugs)}
                disabled={subjectsLoading}
                className="rounded-full bg-white px-3 py-1 text-xs font-medium text-brand-700 ring-1 ring-brand-200 ring-inset hover:bg-brand-50 disabled:opacity-50"
              >
                + {preset.label}
              </button>
            ))}
          </div>
          <CheckList
            id="organization-subjects"
            label="Dersler"
            items={subjectItems}
            selected={subjectIds}
            onChange={(ids) => {
              setSubjectIds(ids)
              setErrors((current) => ({ ...current, subject_ids: '' }))
            }}
            searchPlaceholder="Ders ara"
            emptyText="Ders bulunamadı."
            isLoading={subjectsLoading}
            error={errors.subject_ids || undefined}
            maxHeightClass="max-h-56"
          />
          {organization && (organization.subjects ?? []).length === 0 ? (
            <p className="text-xs text-amber-700">
              Bu kurum için henüz ders seçilmemiş; şu an tüm dersleri kullanabiliyor. Kaydettiğinizde seçtiğiniz derslerle sınırlanır.
            </p>
          ) : null}
          {removedInUse.length > 0 ? (
            <Alert tone="info">
              Kaldırdığınız şu dersler kurumdaki eğitimcilerin branşlarından da kaldırılacak: {removedInUse.join(', ')}.
            </Alert>
          ) : null}
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose} disabled={mutation.isPending}>
            Vazgeç
          </Button>
          <Button type="submit" isLoading={mutation.isPending}>
            Kaydet
          </Button>
        </div>
      </form>
    </Modal>
  )
}
