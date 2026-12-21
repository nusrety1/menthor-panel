import type { ReactNode } from 'react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { CardHeader } from '../../components/ui/Card'
import { ListStatus } from '../../components/ui/ListStatus'
import { SearchInput } from '../../components/ui/SearchInput'
import { TableWrapper, Td, Th } from '../../components/ui/Table'
import { PlusIcon } from '../../components/ui/icons'
import { useAuth } from '../auth/useAuth'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { normalizeApiError } from '../../lib/api'
import type { PanelRosterStudent, OrganizationRef } from '../../types/panel'
import { formatDate, formatNumber } from '../../utils/format'
import { Modal } from '../../components/ui/Modal'
import { useDeleteRosterStudentMutation, useMasterStudentsQuery } from './masters.queries'
import { RosterStudentFormModal } from './RosterStudentFormModal'

export function MasterRosterTab({
  masterId,
  masterName,
  masterOrganization = null,
  onOpenPaper,
}: {
  masterId: number
  masterName: string
  masterOrganization?: OrganizationRef | null
  onOpenPaper: (paperId: number) => void
}) {
  const { isSuperAdmin } = useAuth()
  const [search, setSearch] = useState('')
  const debounced = useDebouncedValue(search, 300)
  const { data: students = [], isPending, isError, error } = useMasterStudentsQuery(masterId, debounced)
  const deleteMutation = useDeleteRosterStudentMutation()

  const [editing, setEditing] = useState<PanelRosterStudent | null | 'new'>(null)
  const [viewing, setViewing] = useState<PanelRosterStudent | null>(null)

  const remove = async (student: PanelRosterStudent) => {
    const confirmed = window.confirm(
      `${student.name} eğitimcinin listesinden çıkarılsın mı? Sınav kağıtları silinmez; öğrencinin adı ve numarası kağıtlarda kalır.`,
    )

    if (!confirmed) {
      return
    }

    try {
      await deleteMutation.mutateAsync(student.id)
    } catch (deleteError) {
      window.alert(normalizeApiError(deleteError).message)
    }
  }

  return (
    <>
      <CardHeader
        title="Öğrenci listesi"
        description={`${formatNumber(students.length)} öğrenci. Uygulama hesabına bağlı öğrencilerin notları profillerinde de görünür.`}
        action={
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <SearchInput id="roster-search" className="sm:w-56" placeholder="Ad veya numara ara" value={search} onChange={setSearch} />
            {isSuperAdmin ? (
              <Button size="sm" leftIcon={<PlusIcon />} onClick={() => setEditing('new')}>
                Öğrenci ata
              </Button>
            ) : null}
          </div>
        }
      />

      <ListStatus
        isPending={isPending}
        isError={isError}
        error={error}
        isEmpty={students.length === 0}
        loadingLabel="Öğrenciler yükleniyor…"
        emptyTitle="Öğrenci yok"
        emptyDescription="Bu eğitimcinin listesinde öğrenci bulunmuyor."
      >
        <TableWrapper>
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr>
                <Th>Öğrenci</Th>
                <Th>Uygulama hesabı</Th>
                <Th>Notlar</Th>
                <Th className="text-right">Kağıt</Th>
                <Th />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((student) => (
                <tr key={student.id} className="transition-colors hover:bg-slate-50">
                  <Td>
                    <button
                      type="button"
                      onClick={() => setViewing(student)}
                      className="text-left font-medium text-slate-900 hover:text-brand-700"
                    >
                      {student.name}
                    </button>
                    <p className="text-xs text-slate-500">No: {student.student_number}</p>
                  </Td>
                  <Td>
                    {student.user ? (
                      <Link to={`/students/${student.user.id}`} className="text-brand-700 hover:text-brand-800">
                        {student.user.email}
                      </Link>
                    ) : (
                      <Badge tone="warning">Bağlı değil</Badge>
                    )}
                  </Td>
                  <Td>
                    <div className="flex max-w-xs flex-wrap gap-1">
                      {(student.papers ?? [])
                        .filter((paper) => paper.grade)
                        .slice(0, 5)
                        .map((paper) => (
                          <button key={paper.id} type="button" onClick={() => onOpenPaper(paper.id)} title={paper.exam_name ?? ''}>
                            <Badge tone="brand">{paper.grade}</Badge>
                          </button>
                        ))}
                      {(student.papers ?? []).every((paper) => !paper.grade) ? (
                        <span className="text-slate-400">—</span>
                      ) : null}
                    </div>
                  </Td>
                  <Td className="text-right tabular-nums">{formatNumber(student.papers_count)}</Td>
                  <Td className="text-right whitespace-nowrap">
                    <Button variant="ghost" size="sm" onClick={() => setViewing(student)}>
                      Detay
                    </Button>
                    {isSuperAdmin ? (
                      <>
                        <Button variant="ghost" size="sm" onClick={() => setEditing(student)}>
                          Düzenle
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                          onClick={() => remove(student)}
                        >
                          Çıkar
                        </Button>
                      </>
                    ) : null}
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrapper>
      </ListStatus>

      {editing !== null ? (
        <RosterStudentFormModal
          masterId={masterId}
          masterName={masterName}
          masterOrganization={masterOrganization}
          student={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      ) : null}

      {viewing ? (
        <RosterStudentDetailModal
          student={viewing}
          onClose={() => setViewing(null)}
          onOpenPaper={(paperId) => {
            setViewing(null)
            onOpenPaper(paperId)
          }}
        />
      ) : null}
    </>
  )
}

/** A roster student's profile on the educator's side: account link and every graded paper. */
export function RosterStudentDetailModal({
  student,
  onClose,
  onOpenPaper,
  actions,
}: {
  student: PanelRosterStudent
  onClose: () => void
  onOpenPaper: (paperId: number) => void
  /** Extra buttons under the profile (e.g. linking an app account). */
  actions?: ReactNode
}) {
  return (
    <Modal onClose={onClose} title={student.name} description={`Okul no: ${student.student_number}`} size="lg">
      <div className="space-y-5">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs text-slate-400">Eğitimci</dt>
            <dd className="text-slate-800">{student.master?.name ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">Kurum</dt>
            <dd className="text-slate-800">{student.organization?.name ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">Listeye eklenme</dt>
            <dd className="text-slate-800">{formatDate(student.created_at)}</dd>
          </div>
          <div className="col-span-2 sm:col-span-3">
            <dt className="text-xs text-slate-400">Uygulama hesabı</dt>
            <dd className="text-slate-800">
              {student.user ? (
                <Link to={`/students/${student.user.id}`} onClick={onClose} className="font-medium text-brand-700 hover:text-brand-800">
                  {student.user.name} · {student.user.email} → Profili aç
                </Link>
              ) : (
                'Bağlı değil'
              )}
            </dd>
          </div>
        </dl>

        <div>
          <h3 className="mb-2 text-sm font-semibold text-slate-900">Sınav kağıtları ve notlar</h3>
          {(student.papers ?? []).length === 0 ? (
            <p className="text-sm text-slate-500">Henüz sınav kağıdı yüklenmemiş.</p>
          ) : (
            <ul className="divide-y divide-slate-100 rounded-lg ring-1 ring-slate-200">
              {(student.papers ?? []).map((paper) => (
                <li key={paper.id} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-800">{paper.exam_name ?? 'Adsız sınav'}</p>
                    <p className="text-xs text-slate-500">
                      {[paper.subject, formatDate(paper.exam_date)].filter((part) => part && part !== '—').join(' · ') || '—'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {paper.grade ? <Badge tone="brand">{paper.grade}</Badge> : <Badge>Not yok</Badge>}
                    <Button variant="secondary" size="sm" onClick={() => onOpenPaper(paper.id)}>
                      Görüntüle
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {actions ? <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">{actions}</div> : null}
      </div>
    </Modal>
  )
}
