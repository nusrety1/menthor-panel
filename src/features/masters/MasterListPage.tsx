import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AccountStatus } from '../../components/ui/AccountStatus'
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
import { userStatusOptions } from '../../utils/labels'
import { useAuth } from '../auth/useAuth'
import { organizationFilterId, useOrganizationOptions, useSubjectOptions } from '../organizations/organizations.queries'
import { MasterFormModal } from './MasterFormModal'
import { useMastersQuery } from './masters.queries'

const FILTER_KEYS = ['status', 'organization_id', 'subject_id'] as const

export function MasterListPage() {
  const filters = useUrlFilters(FILTER_KEYS)
  const { values } = filters
  const navigate = useNavigate()
  const [isCreateOpen, setCreateOpen] = useState(false)

  const params = useMemo(
    () => ({ page: filters.page, per_page: filters.perPage, search: filters.search, ...values }),
    [filters.page, filters.perPage, filters.search, values],
  )

  const { data, isPending, isError, error, isFetching } = useMastersQuery(params)
  const { data: organizations = [] } = useOrganizationOptions()
  const { isSuperAdmin } = useAuth()
  const { data: subjects = [] } = useSubjectOptions(organizationFilterId(values.organization_id))

  const masters = data?.data ?? []
  const paginate = data?.meta?.paginate

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          {paginate ? `${formatNumber(paginate.total)} eğitimci bulundu.` : 'Eğitimcileri inceleyin ve yönetin.'}
          {isFetching && !isPending ? <span className="ml-2 text-xs text-slate-400">Güncelleniyor…</span> : null}
        </p>
        <Button leftIcon={<PlusIcon />} onClick={() => setCreateOpen(true)}>
          Yeni eğitimci
        </Button>
      </div>

      <FilterBar
        hasFilters={filters.hasFilters}
        onClear={filters.clear}
        perPage={filters.perPage}
        onPerPageChange={(value) => filters.setParam('per_page', value)}
      >
        <SearchInput
          id="master-search"
          placeholder="İsim, e-posta veya telefon ara"
          value={filters.searchInput}
          onChange={filters.setSearchInput}
        />
        <FilterSelect
          id="status-filter"
          label="Durum"
          allLabel="Tüm durumlar"
          value={values.status}
          onChange={(value) => filters.setParam('status', value)}
          options={userStatusOptions}
        />
        {isSuperAdmin ? (
          <FilterSelect
            id="organization-filter"
            label="Kurum"
            allLabel="Tüm kurumlar"
            value={values.organization_id}
            onChange={(value) => filters.setParams({ organization_id: value, subject_id: '' })}
            options={[
              { value: 'none', label: 'Bağımsız (kurumsuz)' },
              ...organizations.map((organization) => ({ value: organization.id, label: organization.name })),
            ]}
          />
        ) : null}
        <FilterSelect
          id="subject-filter"
          label="Branş"
          allLabel="Tüm branşlar"
          value={values.subject_id}
          onChange={(value) => filters.setParam('subject_id', value)}
          options={subjects.map((subject) => ({ value: subject.id, label: subject.name }))}
        />
      </FilterBar>

      <Card>
        <ListStatus
          isPending={isPending}
          isError={isError}
          error={error}
          isEmpty={masters.length === 0}
          loadingLabel="Eğitimciler yükleniyor…"
          emptyTitle="Eğitimci bulunamadı"
          emptyDescription={filters.hasFilters ? 'Filtrelere uyan eğitimci yok.' : 'Henüz kayıtlı eğitimci yok.'}
        >
          <TableWrapper>
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <Th>Eğitimci</Th>
                  <Th>Durum</Th>
                  <Th>Kurum</Th>
                  <Th>Branşlar</Th>
                  <Th className="text-right">Öğrenci</Th>
                  <Th className="text-right">Sınav</Th>
                  <Th className="text-right">Kağıt</Th>
                  <Th>Kayıt</Th>
                  <Th />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {masters.map((master) => (
                  <tr
                    key={master.id}
                    className="cursor-pointer transition-colors hover:bg-slate-50"
                    onClick={() => navigate(`/masters/${master.id}`)}
                  >
                    <Td>
                      <div className="flex items-center gap-3">
                        {master.profile_photo_url ? (
                          <img src={master.profile_photo_url} alt="" className="size-9 rounded-full object-cover" />
                        ) : (
                          <span className="flex size-9 items-center justify-center rounded-full bg-emerald-50 text-xs font-semibold text-emerald-700">
                            {master.name.charAt(0).toUpperCase()}
                          </span>
                        )}
                        <div>
                          <Link
                            to={`/masters/${master.id}`}
                            onClick={(event) => event.stopPropagation()}
                            className="font-medium text-slate-900 hover:text-brand-700"
                          >
                            {master.name}
                          </Link>
                          <p className="text-xs text-slate-500">{master.email}</p>
                        </div>
                      </div>
                    </Td>
                    <Td>
                      <AccountStatus status={master.status} emailVerifiedAt={master.email_verified_at} />
                    </Td>
                    <Td>{master.organization?.name ?? <span className="text-slate-400">Bağımsız</span>}</Td>
                    <Td>
                      <div className="flex max-w-56 flex-wrap gap-1">
                        {(master.subjects ?? []).slice(0, 3).map((subject) => (
                          <Badge key={subject.id}>{subject.name}</Badge>
                        ))}
                        {(master.subjects?.length ?? 0) > 3 ? (
                          <Badge>+{(master.subjects?.length ?? 0) - 3}</Badge>
                        ) : null}
                      </div>
                    </Td>
                    <Td className="text-right tabular-nums">{formatNumber(master.students_count)}</Td>
                    <Td className="text-right tabular-nums">{formatNumber(master.exams_count)}</Td>
                    <Td className="text-right tabular-nums">{formatNumber(master.papers_count)}</Td>
                    <Td className="whitespace-nowrap text-slate-500">{formatDate(master.created_at)}</Td>
                    <Td className="text-right">
                      <Link
                        to={`/masters/${master.id}`}
                        onClick={(event) => event.stopPropagation()}
                        className="font-medium text-brand-700 hover:text-brand-800"
                      >
                        Detay
                      </Link>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrapper>
          {paginate ? <Pagination meta={paginate} onPageChange={filters.setPage} /> : null}
        </ListStatus>
      </Card>

      {isCreateOpen ? (
        <MasterFormModal
          master={null}
          onClose={() => setCreateOpen(false)}
          onSaved={(master) => navigate(`/masters/${master.id}`)}
        />
      ) : null}
    </div>
  )
}
