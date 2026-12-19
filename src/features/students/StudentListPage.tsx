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
import { useAuth } from '../auth/useAuth'
import { useUrlFilters } from '../../hooks/useUrlFilters'
import type { PanelStudent } from '../../types/panel'
import { formatDate, formatNumber } from '../../utils/format'
import {
  affiliationLabels,
  educationLevelLabels,
  educationLevelOptions,
  labelFor,
  optionsOf,
  userStatusLabels,
  userStatusOptions,
  userStatusTones,
} from '../../utils/labels'
import { useOrganizationOptions } from '../organizations/organizations.queries'
import { CreateStudentModal } from './CreateStudentModal'
import { StudentQuickViewModal } from './StudentQuickViewModal'
import { useStudentsQuery } from './students.queries'

const FILTER_KEYS = ['status', 'education_level', 'affiliation', 'organization_id', 'master_id'] as const

/** Who the student is attached to: organization, educators, or nobody. */
export function AffiliationCell({ student }: { student: PanelStudent }) {
  const masters = student.masters ?? []

  if (!student.organization && masters.length === 0) {
    return <Badge>Bağımsız</Badge>
  }

  return (
    <div className="flex max-w-60 flex-col items-start gap-1">
      {student.organization ? <Badge tone="brand">{student.organization.name}</Badge> : null}
      {masters.map((master) => (
        <Link
          key={master.roster_id}
          to={`/masters/${master.id}?tab=students`}
          onClick={(event) => event.stopPropagation()}
          className="text-xs text-emerald-700 hover:text-emerald-800"
        >
          {master.name} · No {master.student_number}
        </Link>
      ))}
    </div>
  )
}

export function StudentListPage() {
  const filters = useUrlFilters(FILTER_KEYS)
  const { values } = filters
  const [quickViewId, setQuickViewId] = useState<number | null>(null)
  const { isSuperAdmin } = useAuth()
  const [isCreateOpen, setCreateOpen] = useState(false)

  const params = useMemo(
    () => ({
      page: filters.page,
      per_page: filters.perPage,
      search: filters.search || undefined,
      status: values.status || undefined,
      education_level: values.education_level || undefined,
      affiliation: values.affiliation || undefined,
      organization_id: values.organization_id ? Number(values.organization_id) : undefined,
      master_id: values.master_id ? Number(values.master_id) : undefined,
    }),
    [filters.page, filters.perPage, filters.search, values],
  )

  const { data, isPending, isError, error, isFetching } = useStudentsQuery(params)
  const { data: organizations = [] } = useOrganizationOptions()

  const students = data?.data ?? []
  const paginate = data?.meta?.paginate

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          {paginate
            ? `${formatNumber(paginate.total)} öğrenci bulundu.`
            : 'Uygulamayı kullanan tüm öğrenci hesapları: bağımsız olanlar ve bir kuruma ya da eğitimciye bağlı olanlar.'}
          {isFetching && !isPending ? <span className="ml-2 text-xs text-slate-400">Güncelleniyor…</span> : null}
        </p>
        {isSuperAdmin ? (
          <Button leftIcon={<PlusIcon />} onClick={() => setCreateOpen(true)}>
            Yeni öğrenci
          </Button>
        ) : null}
      </div>

      <FilterBar
        hasFilters={filters.hasFilters}
        onClear={filters.clear}
        perPage={filters.perPage}
        onPerPageChange={(value) => filters.setParam('per_page', value)}
      >
        <SearchInput
          id="student-search"
          placeholder="İsim veya e-posta ara"
          value={filters.searchInput}
          onChange={filters.setSearchInput}
        />
        <FilterSelect
          id="affiliation-filter"
          label="Bağlılık"
          allLabel="Tüm öğrenciler"
          value={values.affiliation}
          onChange={(value) => filters.setParam('affiliation', value)}
          options={optionsOf(affiliationLabels)}
        />
        <FilterSelect
          id="organization-filter"
          label="Kurum"
          allLabel="Tüm kurumlar"
          value={values.organization_id}
          onChange={(value) => filters.setParam('organization_id', value)}
          options={organizations.map((organization) => ({ value: organization.id, label: organization.name }))}
        />
        <FilterSelect
          id="status-filter"
          label="Durum"
          allLabel="Tüm durumlar"
          value={values.status}
          onChange={(value) => filters.setParam('status', value)}
          options={userStatusOptions}
        />
        <FilterSelect
          id="education-filter"
          label="Sınıf veya hedef"
          allLabel="Tüm sınıf/hedefler"
          value={values.education_level}
          onChange={(value) => filters.setParam('education_level', value)}
          options={educationLevelOptions}
        />
        {values.master_id ? (
          <Button variant="secondary" size="sm" onClick={() => filters.setParam('master_id', '')}>
            Eğitimci filtresini kaldır
          </Button>
        ) : null}
      </FilterBar>

      <Card>
        <ListStatus
          isPending={isPending}
          isError={isError}
          error={error}
          isEmpty={students.length === 0}
          loadingLabel="Öğrenciler yükleniyor…"
          emptyTitle="Öğrenci bulunamadı"
          emptyDescription={
            filters.hasFilters
              ? 'Arama kriterlerinize uyan öğrenci yok. Filtreleri temizleyip tekrar deneyin.'
              : 'Henüz kayıtlı öğrenci bulunmuyor.'
          }
        >
          <TableWrapper>
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <Th>Öğrenci</Th>
                  <Th>Durum</Th>
                  <Th>Sınıf / Hedef</Th>
                  <Th>Kurum / Eğitimci</Th>
                  <Th className="text-right">Görüşme</Th>
                  <Th className="text-right">Sınav</Th>
                  <Th>Kayıt tarihi</Th>
                  <Th />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((student) => (
                  <tr
                    key={student.id}
                    className="cursor-pointer transition-colors hover:bg-slate-50"
                    onClick={() => setQuickViewId(student.id)}
                  >
                    <Td>
                      <span className="font-medium text-slate-900">{student.name}</span>
                      <p className="text-xs text-slate-500">{student.email}</p>
                    </Td>
                    <Td>
                      <Badge tone={userStatusTones[student.status]}>{labelFor(userStatusLabels, student.status)}</Badge>
                    </Td>
                    <Td>{labelFor(educationLevelLabels, student.education_level)}</Td>
                    <Td>
                      <AffiliationCell student={student} />
                    </Td>
                    <Td className="text-right tabular-nums">{formatNumber(student.conversations_count)}</Td>
                    <Td className="text-right tabular-nums">{formatNumber(student.exams_count)}</Td>
                    <Td className="whitespace-nowrap text-slate-500">{formatDate(student.created_at)}</Td>
                    <Td className="text-right whitespace-nowrap">
                      <Link
                        to={`/students/${student.id}`}
                        onClick={(event) => event.stopPropagation()}
                        className="font-medium text-brand-700 hover:text-brand-800"
                      >
                        Profil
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

      {quickViewId !== null ? (
        <StudentQuickViewModal studentId={quickViewId} onClose={() => setQuickViewId(null)} />
      ) : null}
      {isCreateOpen ? <CreateStudentModal onClose={() => setCreateOpen(false)} /> : null}
    </div>
  )
}
