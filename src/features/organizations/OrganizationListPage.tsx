import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '../../components/ui/Alert'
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
import { useOrganizationsQuery, useSaveOrganizationMutation } from './organizations.queries'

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

function OrganizationFormModal({
  organization,
  onClose,
}: {
  organization: PanelOrganization | null
  onClose: () => void
}) {
  const mutation = useSaveOrganizationMutation()
  const [name, setName] = useState(organization?.name ?? '')
  const [slug, setSlug] = useState(organization?.slug ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)

    if (name.trim().length < 2) {
      setErrors({ name: 'Kurum adı en az 2 karakter olmalıdır.' })

      return
    }

    try {
      await mutation.mutateAsync({
        organizationId: organization?.id ?? null,
        payload: { name: name.trim(), slug: slug.trim() === '' ? null : slug.trim() },
      })
      onClose()
    } catch (error) {
      const normalized = normalizeApiError(error)
      setFormError(normalized.message)
      setErrors(Object.fromEntries(Object.entries(normalized.fieldErrors).map(([key, value]) => [key, value[0]])))
    }
  }

  return (
    <Modal onClose={onClose} title={organization ? 'Kurumu düzenle' : 'Yeni kurum'}>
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
