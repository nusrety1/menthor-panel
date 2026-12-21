import { useMemo, useState } from 'react'
import { Card } from '../../components/ui/Card'
import { FilterBar, FilterSelect } from '../../components/ui/FilterBar'
import { ListStatus } from '../../components/ui/ListStatus'
import { Pagination } from '../../components/ui/Pagination'
import { SearchInput } from '../../components/ui/SearchInput'
import { useUrlFilters } from '../../hooks/useUrlFilters'
import { formatNumber } from '../../utils/format'
import { examSourceLabels, examStatusLabels, optionsOf, ownerTypeLabels } from '../../utils/labels'
import { useAuth } from '../auth/useAuth'
import { organizationFilterId, useOrganizationOptions, useSubjectOptions } from '../organizations/organizations.queries'
import { useExamsQuery } from './content.queries'
import { ExamDetailModal } from './ExamDetailModal'
import { ExamTable } from './ExamTable'

const FILTER_KEYS = ['owner_type', 'source', 'status', 'subject_id', 'organization_id'] as const

export function ExamListPage() {
  const filters = useUrlFilters(FILTER_KEYS)
  const { values } = filters
  const [openExamId, setOpenExamId] = useState<number | null>(null)

  const params = useMemo(
    () => ({ page: filters.page, per_page: filters.perPage, search: filters.search, ...values }),
    [filters.page, filters.perPage, filters.search, values],
  )

  const { data, isPending, isError, error, isFetching } = useExamsQuery(params)
  const { isSuperAdmin } = useAuth()
  const { data: subjects = [] } = useSubjectOptions(organizationFilterId(values.organization_id))
  const { data: organizations = [] } = useOrganizationOptions()

  const exams = data?.data ?? []
  const paginate = data?.meta?.paginate

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          {paginate
            ? `${formatNumber(paginate.total)} sınav bulundu. Hem öğrencilerin yapay zekayla ürettiği hem eğitimcilerin hazırladığı sınavlar.`
            : 'Sistemdeki tüm sınavlar.'}
        </p>
        {isFetching && !isPending ? <span className="text-xs text-slate-400">Güncelleniyor…</span> : null}
      </div>

      <FilterBar
        hasFilters={filters.hasFilters}
        onClear={filters.clear}
        perPage={filters.perPage}
        onPerPageChange={(value) => filters.setParam('per_page', value)}
      >
        <SearchInput
          id="exam-search"
          placeholder="Sınav başlığı ara"
          value={filters.searchInput}
          onChange={filters.setSearchInput}
        />
        <FilterSelect
          id="owner-filter"
          label="Sahibi"
          allLabel="Tüm sahipler"
          value={values.owner_type}
          onChange={(value) => filters.setParam('owner_type', value)}
          options={optionsOf(ownerTypeLabels)}
        />
        <FilterSelect
          id="source-filter"
          label="Kaynak"
          allLabel="Tüm kaynaklar"
          value={values.source}
          onChange={(value) => filters.setParam('source', value)}
          options={optionsOf(examSourceLabels)}
        />
        <FilterSelect
          id="status-filter"
          label="Durum"
          allLabel="Tüm durumlar"
          value={values.status}
          onChange={(value) => filters.setParam('status', value)}
          options={optionsOf(examStatusLabels)}
        />
        <FilterSelect
          id="subject-filter"
          label="Ders"
          allLabel="Tüm dersler"
          value={values.subject_id}
          onChange={(value) => filters.setParam('subject_id', value)}
          options={subjects.map((subject) => ({ value: subject.id, label: subject.name }))}
        />
        {isSuperAdmin ? (
          <FilterSelect
            id="organization-filter"
            label="Kurum"
            allLabel="Tüm kurumlar"
            value={values.organization_id}
            onChange={(value) => filters.setParams({ organization_id: value, subject_id: '' })}
            options={organizations.map((organization) => ({ value: organization.id, label: organization.name }))}
          />
        ) : null}
      </FilterBar>

      <Card>
        <ListStatus
          isPending={isPending}
          isError={isError}
          error={error}
          isEmpty={exams.length === 0}
          loadingLabel="Sınavlar yükleniyor…"
          emptyTitle="Sınav bulunamadı"
          emptyDescription={filters.hasFilters ? 'Filtrelere uyan sınav yok.' : 'Henüz sınav oluşturulmamış.'}
        >
          <ExamTable exams={exams} onOpen={setOpenExamId} />
          {paginate ? <Pagination meta={paginate} onPageChange={filters.setPage} /> : null}
        </ListStatus>
      </Card>

      {openExamId !== null ? (
        <ExamDetailModal examId={openExamId} onClose={() => setOpenExamId(null)} />
      ) : null}
    </div>
  )
}
