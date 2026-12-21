import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FilterBar, FilterSelect } from '../../components/ui/FilterBar'
import { ListStatus } from '../../components/ui/ListStatus'
import { Pagination } from '../../components/ui/Pagination'
import { SearchInput } from '../../components/ui/SearchInput'
import { TableWrapper, Td, Th } from '../../components/ui/Table'
import { PlusIcon } from '../../components/ui/icons'
import { useUrlFilters } from '../../hooks/useUrlFilters'
import { formatDate, formatNumber } from '../../utils/format'
import { useAuth } from '../auth/useAuth'
import { useOrganizationOptions } from '../organizations/organizations.queries'
import { ClassroomFormModal } from './ClassroomFormModal'
import { useClassroomsQuery } from './classrooms.queries'

const FILTER_KEYS = ['organization_id', 'master_id'] as const

export function ClassroomListPage() {
  const filters = useUrlFilters(FILTER_KEYS)
  const { values } = filters
  const { isSuperAdmin } = useAuth()
  const [editing, setEditing] = useState<number | 'new' | null>(null)

  const params = useMemo(
    () => ({ page: filters.page, per_page: filters.perPage, search: filters.search, ...values }),
    [filters.page, filters.perPage, filters.search, values],
  )
  const { data, isPending, isError, error, isFetching } = useClassroomsQuery(params)
  const { data: organizations = [] } = useOrganizationOptions()

  const classrooms = data?.data ?? []
  const paginate = data?.meta?.paginate

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-slate-500">
          Sınıflar (5-C, 12 Sayısal…) öğrencileri ve o sınıfa derse giren eğitimcileri bir araya getirir. Bir eğitimci
          birden fazla sınıfa, bir sınıf birden fazla eğitimciye bağlanabilir; sınıfın eğitimcileri sınıftaki tüm
          öğrencileri uygulamada görür.
          {isFetching && !isPending ? <span className="ml-2 text-xs text-slate-400">Güncelleniyor…</span> : null}
        </p>
        <Button leftIcon={<PlusIcon />} onClick={() => setEditing('new')}>
          Yeni sınıf
        </Button>
      </div>

      <FilterBar
        hasFilters={filters.hasFilters}
        onClear={filters.clear}
        perPage={filters.perPage}
        onPerPageChange={(value) => filters.setParam('per_page', value)}
      >
        <SearchInput id="classroom-search" placeholder="Sınıf ara" value={filters.searchInput} onChange={filters.setSearchInput} />
        {isSuperAdmin ? (
          <FilterSelect
            id="classroom-organization"
            label="Kurum"
            allLabel="Tüm kurumlar"
            value={values.organization_id}
            onChange={(value) => filters.setParam('organization_id', value)}
            options={[
              { value: 'none', label: 'Bağımsız eğitimci sınıfları' },
              ...organizations.map((organization) => ({ value: organization.id, label: organization.name })),
            ]}
          />
        ) : null}
      </FilterBar>

      <Card>
        <ListStatus
          isPending={isPending}
          isError={isError}
          error={error}
          isEmpty={classrooms.length === 0}
          loadingLabel="Sınıflar yükleniyor…"
          emptyTitle="Sınıf bulunamadı"
          emptyDescription={filters.hasFilters ? 'Filtrelere uyan sınıf yok.' : 'Henüz sınıf oluşturulmamış.'}
          emptyAction={
            filters.hasFilters ? null : (
              <Button leftIcon={<PlusIcon />} onClick={() => setEditing('new')}>
                İlk sınıfı oluştur
              </Button>
            )
          }
        >
          <TableWrapper>
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <Th>Sınıf</Th>
                  <Th>Eğitimciler</Th>
                  <Th className="text-right">Öğrenci</Th>
                  <Th>Kurum</Th>
                  <Th>Oluşturulma</Th>
                  <Th />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {classrooms.map((classroom) => (
                  <tr
                    key={classroom.id}
                    onClick={() => setEditing(classroom.id)}
                    className="cursor-pointer transition-colors hover:bg-slate-50"
                  >
                    <Td>
                      <p className="font-medium text-slate-900">{classroom.name}</p>
                      {classroom.created_by ? (
                        <p className="text-xs text-slate-500">Eğitimci uygulamasında oluşturuldu</p>
                      ) : null}
                    </Td>
                    <Td>
                      {classroom.masters.length === 0 ? (
                        <span className="text-slate-400">Eğitimci atanmadı</span>
                      ) : (
                        <div className="flex max-w-80 flex-wrap gap-1">
                          {classroom.masters.map((master) => (
                            <Link
                              key={master.id}
                              to={`/masters/${master.id}`}
                              onClick={(event) => event.stopPropagation()}
                              className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100"
                            >
                              {master.name}
                            </Link>
                          ))}
                        </div>
                      )}
                    </Td>
                    <Td className="text-right tabular-nums">{formatNumber(classroom.students_count)}</Td>
                    <Td>
                      {classroom.organization ? (
                        <Badge tone="brand">{classroom.organization.name}</Badge>
                      ) : (
                        <Badge>Bağımsız</Badge>
                      )}
                    </Td>
                    <Td className="whitespace-nowrap text-slate-500">{formatDate(classroom.created_at)}</Td>
                    <Td className="text-right">
                      <Button variant="ghost" size="sm" onClick={(event) => {
                        event.stopPropagation()
                        setEditing(classroom.id)
                      }}>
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
        <ClassroomFormModal classroomId={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
      ) : null}
    </div>
  )
}
