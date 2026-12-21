import { useMemo, useState } from 'react'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FilterBar, FilterSelect } from '../../components/ui/FilterBar'
import { ListStatus } from '../../components/ui/ListStatus'
import { Pagination } from '../../components/ui/Pagination'
import { SearchInput } from '../../components/ui/SearchInput'
import { TableWrapper, Td, Th } from '../../components/ui/Table'
import { useUrlFilters } from '../../hooks/useUrlFilters'
import { formatDateTime, formatNumber } from '../../utils/format'
import { useAuth } from '../auth/useAuth'
import { useMasterOptions } from '../masters/masters.queries'
import { organizationFilterId, useOrganizationOptions, useSubjectOptions } from '../organizations/organizations.queries'
import { AssignmentDetailModal } from './AssignmentDetailModal'
import { useAssignmentsQuery } from './assignments.queries'

const FILTER_KEYS = ['organization_id', 'master_id', 'subject_id', 'status'] as const

/**
 * Homework educators gave. An organization administrator sees their
 * organization's educators' homework; a global administrator everyone's,
 * independent educators included.
 */
export function AssignmentListPage() {
  const { isSuperAdmin } = useAuth()
  const filters = useUrlFilters(FILTER_KEYS)
  const { values } = filters
  const [openId, setOpenId] = useState<number | null>(null)

  const params = useMemo(
    () => ({ page: filters.page, per_page: filters.perPage, search: filters.search, ...values }),
    [filters.page, filters.perPage, filters.search, values],
  )

  const { data, isPending, isError, error, isFetching } = useAssignmentsQuery(params)
  // Educators and subjects follow the chosen organization.
  const { data: subjects = [] } = useSubjectOptions(organizationFilterId(values.organization_id))
  const { data: organizations = [] } = useOrganizationOptions()
  const { data: masters = [] } = useMasterOptions('', values.organization_id)

  const assignments = data?.data ?? []
  const paginate = data?.meta?.paginate

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          {paginate ? `${formatNumber(paginate.total)} ödev bulundu.` : 'Eğitimcilerin verdiği ödevler.'} Teslim tarihleri takvimde de görünür.
        </p>
        {isFetching && !isPending ? <span className="text-xs text-slate-400">Güncelleniyor…</span> : null}
      </div>

      <FilterBar
        hasFilters={filters.hasFilters}
        onClear={filters.clear}
        perPage={filters.perPage}
        onPerPageChange={(value) => filters.setParam('per_page', value)}
      >
        <SearchInput id="assignment-search" placeholder="Ödev başlığı ara" value={filters.searchInput} onChange={filters.setSearchInput} />
        {isSuperAdmin ? (
          <FilterSelect
            id="assignment-organization"
            label="Kurum"
            allLabel="Tüm kurumlar"
            value={values.organization_id}
            onChange={(value) => filters.setParams({ organization_id: value, master_id: '', subject_id: '' })}
            options={[{ value: 'none', label: 'Bağımsız eğitimciler' }, ...organizations.map((item) => ({ value: item.id, label: item.name }))]}
          />
        ) : null}
        <FilterSelect
          id="assignment-master"
          label="Eğitimci"
          allLabel="Tüm eğitimciler"
          value={values.master_id}
          onChange={(value) => filters.setParam('master_id', value)}
          options={masters.map((master) => ({ value: master.id, label: master.name }))}
        />
        <FilterSelect
          id="assignment-subject"
          label="Ders"
          allLabel="Tüm dersler"
          value={values.subject_id}
          onChange={(value) => filters.setParam('subject_id', value)}
          options={[{ value: 'none', label: 'Derssiz ödevler' }, ...subjects.map((subject) => ({ value: subject.id, label: subject.name }))]}
        />
        <FilterSelect
          id="assignment-status"
          label="Teslim tarihi"
          allLabel="Tüm ödevler"
          value={values.status}
          onChange={(value) => filters.setParam('status', value)}
          options={[
            { value: 'upcoming', label: 'Teslimi yaklaşanlar' },
            { value: 'past', label: 'Teslim tarihi geçenler' },
          ]}
        />
      </FilterBar>

      <Card>
        <ListStatus
          isPending={isPending}
          isError={isError}
          error={error}
          isEmpty={assignments.length === 0}
          loadingLabel="Ödevler yükleniyor…"
          emptyTitle="Ödev bulunamadı"
          emptyDescription={filters.hasFilters ? 'Filtrelere uyan ödev yok.' : 'Henüz ödev verilmemiş.'}
        >
          <TableWrapper>
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <Th>Ödev</Th>
                  <Th>Eğitimci</Th>
                  <Th>Ders</Th>
                  <Th>Teslim tarihi</Th>
                  <Th className="text-right">Teslim</Th>
                  <Th />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {assignments.map((assignment) => (
                  <tr key={assignment.id} className="transition-colors hover:bg-slate-50">
                    <Td className="min-w-56">
                      <button
                        type="button"
                        onClick={() => setOpenId(assignment.id)}
                        className="text-left font-medium text-slate-900 hover:text-brand-700"
                      >
                        {assignment.title}
                      </button>
                      <p className="text-xs text-slate-500">{assignment.organization?.name ?? 'Bağımsız eğitimci'}</p>
                    </Td>
                    <Td>{assignment.master?.name ?? '—'}</Td>
                    <Td>{assignment.subject ? assignment.subject.name : <span className="text-slate-400">Ders yok</span>}</Td>
                    <Td className="whitespace-nowrap">
                      {formatDateTime(assignment.due_at)}
                      {assignment.is_past_due ? (
                        <Badge className="ml-2" tone="neutral">
                          Süresi doldu
                        </Badge>
                      ) : null}
                    </Td>
                    <Td className="text-right tabular-nums">
                      {formatNumber(assignment.submissions_count ?? 0)} / {formatNumber(assignment.students_count ?? 0)}
                    </Td>
                    <Td className="text-right">
                      <Button variant="secondary" size="sm" onClick={() => setOpenId(assignment.id)}>
                        Detay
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

      {openId !== null ? <AssignmentDetailModal assignmentId={openId} onClose={() => setOpenId(null)} /> : null}
    </div>
  )
}
