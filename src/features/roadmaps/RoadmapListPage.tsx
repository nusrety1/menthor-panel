import { useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FilterBar, FilterSelect } from '../../components/ui/FilterBar'
import { ListStatus } from '../../components/ui/ListStatus'
import { Pagination } from '../../components/ui/Pagination'
import { SearchInput } from '../../components/ui/SearchInput'
import { TableWrapper, Td, Th } from '../../components/ui/Table'
import { Tabs } from '../../components/ui/Tabs'
import { useUrlFilters } from '../../hooks/useUrlFilters'
import { formatDate, formatNumber } from '../../utils/format'
import { useAuth } from '../auth/useAuth'
import { ExamCurriculumList } from './ExamCurriculumList'
import { RoadmapDetailModal } from './RoadmapDetailModal'
import { RoadmapBar, RoadmapPace } from './RoadmapPace'
import { useRoadmapExamsQuery, useRoadmapsQuery } from './roadmaps.queries'

const FILTER_KEYS = ['exam_format_id'] as const

/**
 * Students' exam roadmaps, for global administrators only: the feature is not
 * open to organizations or educators.
 */
export function RoadmapListPage() {
  const { isSuperAdmin } = useAuth()

  return isSuperAdmin ? <RoadmapOverview /> : <Navigate to="/dashboard" replace />
}

function RoadmapOverview() {
  const [tab, setTab] = useState<'students' | 'exams'>('students')

  return (
    <div className="space-y-5">
      <Tabs
        items={[
          { value: 'students', label: 'Öğrencilerin yol haritaları' },
          { value: 'exams', label: 'Sınav müfredatları' },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'students' ? <StudentRoadmaps /> : <ExamCurriculumList />}
    </div>
  )
}

function StudentRoadmaps() {
  const filters = useUrlFilters(FILTER_KEYS)
  const { values } = filters
  const [openId, setOpenId] = useState<number | null>(null)

  const params = useMemo(
    () => ({ page: filters.page, per_page: filters.perPage, search: filters.search, ...values }),
    [filters.page, filters.perPage, filters.search, values],
  )
  const { data, isPending, isError, error } = useRoadmapsQuery(params)
  const { data: exams = [] } = useRoadmapExamsQuery()

  const roadmaps = data?.data ?? []
  const paginate = data?.meta?.paginate

  return (
    <>
      <p className="text-sm text-slate-500">
        {paginate ? `${formatNumber(paginate.total)} yol haritası.` : ''} Çubuktaki turuncu çizgi, planın bugüne kadar beklediği oranı gösterir.
      </p>

      <FilterBar
        hasFilters={filters.hasFilters}
        onClear={filters.clear}
        perPage={filters.perPage}
        onPerPageChange={(value) => filters.setParam('per_page', value)}
      >
        <SearchInput id="roadmap-search" placeholder="Öğrenci adı veya e-posta ara" value={filters.searchInput} onChange={filters.setSearchInput} />
        <FilterSelect
          id="roadmap-exam"
          label="Sınav"
          allLabel="Tüm sınavlar"
          value={values.exam_format_id}
          onChange={(value) => filters.setParam('exam_format_id', value)}
          options={exams.map((exam) => ({ value: exam.id, label: exam.name }))}
        />
      </FilterBar>

      <Card>
        <ListStatus
          isPending={isPending}
          isError={isError}
          error={error}
          isEmpty={roadmaps.length === 0}
          loadingLabel="Yol haritaları yükleniyor…"
          emptyTitle="Yol haritası bulunamadı"
          emptyDescription={filters.hasFilters ? 'Filtrelere uyan yol haritası yok.' : 'Henüz hiçbir öğrenci yol haritası çıkarmadı.'}
        >
          <TableWrapper>
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <Th>Öğrenci</Th>
                  <Th>Sınav</Th>
                  <Th>Durum</Th>
                  <Th>İlerleme</Th>
                  <Th>Hafta</Th>
                  <Th>Hedef tarih</Th>
                  <Th />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {roadmaps.map((roadmap) => (
                  <tr key={roadmap.id} className="transition-colors hover:bg-slate-50">
                    <Td>
                      <span className="font-medium text-slate-900">{roadmap.user?.name}</span>
                      <p className="text-xs text-slate-500">{roadmap.user?.email}</p>
                    </Td>
                    <Td className="whitespace-nowrap">{roadmap.exam.name}</Td>
                    <Td>
                      <RoadmapPace progress={roadmap.progress} />
                    </Td>
                    <Td>
                      <RoadmapBar progress={roadmap.progress} />
                    </Td>
                    <Td className="whitespace-nowrap tabular-nums">
                      {roadmap.current_week}/{roadmap.total_weeks}
                    </Td>
                    <Td className="whitespace-nowrap text-slate-500">{formatDate(roadmap.target_date)}</Td>
                    <Td className="text-right">
                      <Button variant="secondary" size="sm" onClick={() => setOpenId(roadmap.id)}>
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

      {openId !== null ? <RoadmapDetailModal roadmapId={openId} onClose={() => setOpenId(null)} /> : null}
    </>
  )
}
