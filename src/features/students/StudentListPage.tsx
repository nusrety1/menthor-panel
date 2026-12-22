import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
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
import type { PanelStudent, PanelStudentRow } from '../../types/panel'
import { formatDate, formatNumber } from '../../utils/format'
import {
  affiliationLabels,
  educationLevelLabels,
  educationLevelOptions,
  labelFor,
  optionsOf,
  userStatusOptions,
} from '../../utils/labels'
import { useClassroomsQuery } from '../classrooms/classrooms.queries'
import { useAuth } from '../auth/useAuth'
import { useOrganizationOptions } from '../organizations/organizations.queries'
import { CreateStudentModal } from './CreateStudentModal'
import { StudentQuickViewModal } from './StudentQuickViewModal'
import { StudentRecordModal } from './StudentRecordModal'
import { useStudentRowsQuery } from './students.queries'

const FILTER_KEYS = ['account', 'status', 'education_level', 'affiliation', 'organization_id', 'master_id', 'classroom_id'] as const

const accountOptions = [
  { value: 'with', label: 'Uygulama hesabı olanlar' },
  { value: 'without', label: 'Uygulama hesabı olmayanlar' },
]

type Opened = { kind: 'account' | 'record'; id: number } | null

/** Who the student is attached to: organization, classrooms, educators, or nobody. */
export function AffiliationCell({ student }: { student: Pick<PanelStudent, 'organization' | 'masters' | 'classrooms'> }) {
  const masters = student.masters ?? []
  const classrooms = student.classrooms ?? []

  if (!student.organization && masters.length === 0 && classrooms.length === 0) {
    return <Badge>Bağımsız</Badge>
  }

  return (
    <div className="flex max-w-60 flex-col items-start gap-1">
      {student.organization ? <Badge tone="brand">{student.organization.name}</Badge> : null}
      {classrooms.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {classrooms.map((classroom) => (
            <Badge key={classroom.id}>{classroom.name}</Badge>
          ))}
        </div>
      ) : null}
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
  const [opened, setOpened] = useState<Opened>(null)
  const [isCreateOpen, setCreateOpen] = useState(false)

  const params = useMemo(
    () => ({
      page: filters.page,
      per_page: filters.perPage,
      search: filters.search || undefined,
      account: values.account === 'with' || values.account === 'without' ? (values.account as 'with' | 'without') : undefined,
      status: values.status || undefined,
      education_level: values.education_level || undefined,
      affiliation: values.affiliation || undefined,
      organization_id: values.organization_id ? Number(values.organization_id) : undefined,
      master_id: values.master_id ? Number(values.master_id) : undefined,
      classroom_id: values.classroom_id ? Number(values.classroom_id) : undefined,
    }),
    [filters.page, filters.perPage, filters.search, values],
  )

  const { data, isPending, isError, error, isFetching } = useStudentRowsQuery(params)
  const { isSuperAdmin } = useAuth()
  const { data: organizations = [] } = useOrganizationOptions()
  const { data: classroomData } = useClassroomsQuery({
    page: 1,
    per_page: 100,
    organization_id: values.organization_id || undefined,
  })
  const classroomOptions = (classroomData?.data ?? []).map((classroom) => ({
    value: classroom.id,
    label: classroom.organization && !values.organization_id
      ? `${classroom.name} · ${classroom.organization.name}`
      : classroom.name,
  }))

  const students: PanelStudentRow[] = data?.data ?? []
  const accountOnlyFilter = Boolean(values.status || values.education_level) && values.account !== 'with'
  const paginate = data?.meta?.paginate

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          {paginate
            ? `${formatNumber(paginate.total)} öğrenci bulundu.`
            : 'Uygulama hesapları ve eğitimcilerin listesindeki, henüz uygulama hesabı olmayan öğrenciler.'}
          {isFetching && !isPending ? <span className="ml-2 text-xs text-slate-400">Güncelleniyor…</span> : null}
        </p>
        <Button leftIcon={<PlusIcon />} onClick={() => setCreateOpen(true)}>
          Yeni öğrenci
        </Button>
      </div>

      <FilterBar
        hasFilters={filters.hasFilters}
        onClear={filters.clear}
        perPage={filters.perPage}
        onPerPageChange={(value) => filters.setParam('per_page', value)}
      >
        <SearchInput
          id="student-search"
          placeholder="İsim, e-posta veya okul no ara"
          value={filters.searchInput}
          onChange={filters.setSearchInput}
        />
        <FilterSelect
          id="account-filter"
          label="Uygulama hesabı"
          allLabel="Hesabı olan ve olmayan"
          value={values.account}
          onChange={(value) => filters.setParam('account', value)}
          options={accountOptions}
        />
        <FilterSelect
          id="affiliation-filter"
          label="Bağlılık"
          allLabel="Tüm öğrenciler"
          value={values.affiliation}
          onChange={(value) => filters.setParam('affiliation', value)}
          options={optionsOf(affiliationLabels)}
        />
        {isSuperAdmin ? (
          <FilterSelect
            id="organization-filter"
            label="Kurum"
            allLabel="Tüm kurumlar"
            value={values.organization_id}
            onChange={(value) => filters.setParams({ organization_id: value, classroom_id: '' })}
            options={organizations.map((organization) => ({ value: organization.id, label: organization.name }))}
          />
        ) : null}
        <FilterSelect
          id="classroom-filter"
          label="Sınıf"
          allLabel="Tüm sınıflar"
          value={values.classroom_id}
          onChange={(value) => filters.setParam('classroom_id', value)}
          options={classroomOptions}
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
          label="Seviye veya hedef"
          allLabel="Tüm seviye/hedefler"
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

      {accountOnlyFilter ? (
        <p className="-mt-2 text-xs text-slate-500">
          Durum ve seviye yalnızca uygulama hesaplarında olduğu için bu filtrelerde hesabı olmayan öğrenciler listelenmez.
        </p>
      ) : null}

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
                  <Th>Seviye / Hedef</Th>
                  <Th>Kurum / Sınıf / Eğitimci</Th>
                  <Th className="text-right">Görüşme</Th>
                  <Th className="text-right">Sınav</Th>
                  <Th>Kayıt tarihi</Th>
                  <Th />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((student) =>
                  student.kind === 'record' ? (
                    <tr
                      key={`record-${student.id}`}
                      className="cursor-pointer transition-colors hover:bg-slate-50"
                      onClick={() => setOpened({ kind: 'record', id: student.id })}
                    >
                      <Td>
                        <span className="font-medium text-slate-900">{student.name}</span>
                        <p className="text-xs text-slate-500">Okul no {student.student_number}</p>
                      </Td>
                      <Td>
                        <Badge tone="warning">Uygulama hesabı yok</Badge>
                      </Td>
                      <Td className="text-slate-400">—</Td>
                      <Td>
                        <AffiliationCell student={student} />
                      </Td>
                      <Td className="text-right text-slate-400">—</Td>
                      <Td className="text-right text-slate-400">—</Td>
                      <Td className="whitespace-nowrap text-slate-500">{formatDate(student.created_at)}</Td>
                      <Td className="text-right whitespace-nowrap">
                        <span className="font-medium text-brand-700">Kayıt</span>
                      </Td>
                    </tr>
                  ) : (
                    <tr
                      key={`account-${student.id}`}
                      className="cursor-pointer transition-colors hover:bg-slate-50"
                      onClick={() => setOpened({ kind: 'account', id: student.id })}
                    >
                      <Td>
                        <span className="font-medium text-slate-900">{student.name}</span>
                        <p className="text-xs text-slate-500">{student.email}</p>
                      </Td>
                      <Td>
                        <AccountStatus status={student.status} emailVerifiedAt={student.email_verified_at} />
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
                  ),
                )}
              </tbody>
            </table>
          </TableWrapper>
          {paginate ? <Pagination meta={paginate} onPageChange={filters.setPage} /> : null}
        </ListStatus>
      </Card>

      {opened?.kind === 'account' ? <StudentQuickViewModal studentId={opened.id} onClose={() => setOpened(null)} /> : null}
      {opened?.kind === 'record' ? <StudentRecordModal recordId={opened.id} onClose={() => setOpened(null)} /> : null}
      {isCreateOpen ? <CreateStudentModal onClose={() => setCreateOpen(false)} /> : null}
    </div>
  )
}
