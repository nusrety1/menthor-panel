import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { CheckList, type CheckListItem } from '../../components/ui/CheckList'
import { Input } from '../../components/ui/Input'
import { Modal } from '../../components/ui/Modal'
import { Select } from '../../components/ui/Select'
import { Spinner } from '../../components/ui/Spinner'
import { normalizeApiError } from '../../lib/api'
import type { PanelClassroom, PanelClassroomStudent } from '../../types/panel'
import { cn } from '../../utils/cn'
import { useAuth } from '../auth/useAuth'
import { useMastersQuery } from '../masters/masters.queries'
import { useOrganizationOptions } from '../organizations/organizations.queries'
import { AccountAdder, type PendingAccount } from './AccountAdder'
import type { ClassroomCandidateFilter } from './classrooms.api'
import {
  useClassroomCandidatesQuery,
  useClassroomDetailQuery,
  useDeleteClassroomMutation,
  useSaveClassroomMutation,
} from './classrooms.queries'

type FieldErrors = Partial<Record<'name' | 'organization_id' | 'master_ids' | 'student_ids', string>>

/**
 * Creates or edits a classroom: organization (fixed once created) → name →
 * educators → students. Each student is listed once, with the classrooms they
 * already sit in. An organization's classroom can list the selected
 * educators' students, the students without a classroom, or the whole
 * organization; an independent classroom only its educators' students.
 * Switching the list keeps what is selected.
 */

const FILTERS: [ClassroomCandidateFilter, string][] = [
  ['masters', 'Eğitimcilerin öğrencileri'],
  ['unassigned', 'Sınıfı olmayanlar'],
  ['all', 'Tüm kurum'],
]
export function ClassroomFormModal({ classroomId, onClose }: { classroomId: number | null; onClose: () => void }) {
  const isCreate = classroomId === null
  const { data: classroom, isPending, isError, error } = useClassroomDetailQuery(classroomId)

  if (!isCreate && isPending) {
    return (
      <Modal onClose={onClose} title="Sınıf" size="xl">
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
          <Spinner className="size-5 text-brand-600" /> Sınıf yükleniyor…
        </div>
      </Modal>
    )
  }

  if (!isCreate && (isError || !classroom)) {
    return (
      <Modal onClose={onClose} title="Sınıf" size="xl">
        <Alert>{normalizeApiError(error).message}</Alert>
      </Modal>
    )
  }

  return <ClassroomForm classroom={classroom ?? null} onClose={onClose} />
}

function ClassroomForm({ classroom, onClose }: { classroom: PanelClassroom | null; onClose: () => void }) {
  const isCreate = classroom === null
  const { isSuperAdmin, user } = useAuth()
  const lockedOrganization = isSuperAdmin ? null : (user?.organization ?? null)
  const { data: organizations = [] } = useOrganizationOptions()

  const [name, setName] = useState(classroom?.name ?? '')
  const [organizationValue, setOrganizationValue] = useState<string>(() => {
    if (classroom) return classroom.organization ? String(classroom.organization.id) : ''
    return lockedOrganization ? String(lockedOrganization.id) : ''
  })
  const [masterIds, setMasterIds] = useState<number[]>(() => classroom?.masters.map((master) => master.id) ?? [])
  const [studentIds, setStudentIds] = useState<number[]>(() => classroom?.students?.map((student) => student.id) ?? [])
  const [pendingAccounts, setPendingAccounts] = useState<PendingAccount[]>([])
  const [candidateFilter, setCandidateFilter] = useState<ClassroomCandidateFilter>(() =>
    classroom?.organization && (classroom.masters.length ?? 0) === 0 ? 'unassigned' : 'masters',
  )
  // Seçili öğrencilerin satırları: filtre değişince listede olmasalar da görünür ve seçili kalırlar.
  const [selectedRows, setSelectedRows] = useState<Map<number, PanelClassroomStudent>>(
    () => new Map((classroom?.students ?? []).map((student) => [student.id, student])),
  )
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)

  const save = useSaveClassroomMutation()
  const remove = useDeleteClassroomMutation()

  const organizationId = organizationValue === '' ? null : Number(organizationValue)
  const organizationName =
    classroom?.organization?.name ??
    lockedOrganization?.name ??
    organizations.find((organization) => organization.id === organizationId)?.name ??
    null

  // Eğitimciler: sınıfın kurumundakiler (kurumsuz sınıf için bağımsız eğitimciler).
  const mastersQuery = useMastersQuery({
    page: 1,
    per_page: 100,
    organization_id: organizationId === null ? 'none' : String(organizationId),
  })
  const masterItems: CheckListItem[] = useMemo(
    () =>
      (mastersQuery.data?.data ?? []).map((master) => ({
        id: master.id,
        title: master.name,
        subtitle: [master.subjects?.map((subject) => subject.name).join(', '), master.email].filter(Boolean).join(' · '),
        keywords: master.email,
      })),
    [mastersQuery.data],
  )

  const effectiveFilter: ClassroomCandidateFilter = organizationId === null ? 'masters' : candidateFilter
  const candidateParams = useMemo(
    () => ({
      organization_id: organizationId,
      master_ids: [...masterIds].sort((a, b) => a - b),
      classroom_id: classroom?.id ?? null,
      filter: effectiveFilter,
    }),
    [organizationId, masterIds, classroom?.id, effectiveFilter],
  )
  const needsMaster = effectiveFilter === 'masters' && masterIds.length === 0
  const candidatesQuery = useClassroomCandidatesQuery(candidateParams, !needsMaster)

  // Listede olmayan seçili öğrenciler de görünür (filtre değişse de seçim korunur).
  const candidates = useMemo(() => {
    const rows = needsMaster ? [] : (candidatesQuery.data ?? [])
    const listed = new Set(rows.map((student) => student.id))
    const kept = studentIds.flatMap((id) => {
      const row = selectedRows.get(id)
      return row && !listed.has(id) ? [row] : []
    })

    return [...kept, ...rows]
  }, [candidatesQuery.data, needsMaster, studentIds, selectedRows])

  // Bağımsız sınıf: yalnızca eğitimcilerinin öğrencileri girebilir; eğitimci çıkarılınca
  // artık listede olmayan öğrenciler seçimden düşer.
  useEffect(() => {
    if (organizationId !== null || !candidatesQuery.data || candidatesQuery.isPlaceholderData) return
    const available = new Set(candidatesQuery.data.map((student) => student.id))
    setStudentIds((current) => {
      const next = current.filter((studentId) => available.has(studentId))
      return next.length === current.length ? current : next
    })
  }, [organizationId, candidatesQuery.data, candidatesQuery.isPlaceholderData])

  const changeStudents = (ids: number[]) => {
    setStudentIds(ids)
    setSelectedRows((current) => {
      const next = new Map<number, PanelClassroomStudent>()
      const byId = new Map(candidates.map((student) => [student.id, student]))
      for (const id of ids) {
        const row = byId.get(id) ?? current.get(id)
        if (row) next.set(id, row)
      }
      return next
    })
    setErrors((current) => ({ ...current, student_ids: undefined }))
  }

  const studentItems: CheckListItem[] = useMemo(
    () =>
      candidates.map((student) => {
        const otherClassrooms = (student.classrooms ?? []).filter((item) => item.id !== classroom?.id)

        return {
          id: student.id,
          title: student.name,
          subtitle: [
            `No ${student.student_number}`,
            otherClassrooms.length > 0 ? `Şu an: ${otherClassrooms.map((item) => item.name).join(', ')}` : 'Sınıfı yok',
            student.master ? `Eğitimci: ${student.master.name}` : null,
            student.user ? student.user.email : 'Uygulama hesabı yok',
          ]
            .filter(Boolean)
            .join(' · '),
          keywords: `${student.student_number} ${student.master?.name ?? ''} ${student.user?.email ?? ''}`,
        }
      }),
    [candidates, classroom?.id],
  )

  const changeOrganization = (value: string) => {
    setOrganizationValue(value)
    setMasterIds([])
    setStudentIds([])
    setSelectedRows(new Map())
    setPendingAccounts([])
  }

  // Sınıfta zaten olan hesaplar hesap ekleme listesinde tekrar önerilmez.
  const memberUserIds = useMemo(
    () =>
      new Set(
        candidates
          .filter((student) => studentIds.includes(student.id) && student.user)
          .map((student) => student.user!.id),
      ),
    [candidates, studentIds],
  )

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)

    const trimmed = name.trim()
    const nextErrors: FieldErrors = {}
    if (trimmed === '') nextErrors.name = 'Sınıf adı zorunludur.'
    if (needsMaster) nextErrors.master_ids = 'Kuruma bağlı olmayan bir sınıf için en az bir eğitimci seçin.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const missingNumber = pendingAccounts.find((item) => !item.knownNumber && item.student_number.trim() === '')
    if (missingNumber) {
      setFormError(`${missingNumber.user.name} için okul numarası girin.`)
      return
    }

    try {
      await save.mutateAsync({
        classroomId: classroom?.id ?? null,
        payload: {
          name: trimmed,
          organization_id: organizationId,
          master_ids: masterIds,
          student_ids: studentIds,
          new_accounts: pendingAccounts.map((item) => ({
            user_id: item.user.id,
            student_number: item.student_number.trim() === '' ? null : item.student_number.trim(),
          })),
        },
      })
      onClose()
    } catch (caught) {
      const normalized = normalizeApiError(caught)
      setFormError(normalized.message)
      setErrors(
        Object.fromEntries(
          Object.entries(normalized.fieldErrors).map(([key, value]) => [key.replace(/\.\d+$/, ''), value[0]]),
        ) as FieldErrors,
      )
    }
  }

  const onDelete = async () => {
    if (!classroom) return
    const confirmed = window.confirm(
      `“${classroom.name}” sınıfı silinsin mi? Öğrenciler ve eğitimciler silinmez, yalnızca sınıftan çıkarılır.`,
    )
    if (!confirmed) return

    try {
      await remove.mutateAsync(classroom.id)
      onClose()
    } catch (caught) {
      setFormError(normalizeApiError(caught).message)
    }
  }

  const isBusy = save.isPending || remove.isPending

  return (
    <Modal
      onClose={onClose}
      title={isCreate ? 'Yeni sınıf' : 'Sınıfı düzenle'}
      description={isCreate ? 'Sınıf adını girin, eğitimcileri ve öğrencileri seçin.' : (organizationName ?? 'Bağımsız eğitimci sınıfı')}
      size="xl"
    >
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {formError ? <Alert>{formError}</Alert> : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            id="classroom-name"
            label="Sınıf adı"
            placeholder="Örn. 5-C, 12 Sayısal, Hafta sonu grubu"
            maxLength={100}
            value={name}
            onChange={(event) => setName(event.target.value)}
            error={errors.name}
          />
          <div>
            <Select
              id="classroom-organization"
              label="Kurum"
              value={organizationValue}
              disabled={!isCreate || lockedOrganization !== null}
              onChange={(event) => changeOrganization(event.target.value)}
              error={errors.organization_id}
            >
              {!isCreate || lockedOrganization ? (
                <option value={organizationValue}>{organizationName ?? 'Bağımsız (kurum yok)'}</option>
              ) : (
                <>
                  <option value="">Bağımsız (kurum yok)</option>
                  {organizations.map((organization) => (
                    <option key={organization.id} value={organization.id}>
                      {organization.name}
                    </option>
                  ))}
                </>
              )}
            </Select>
            <p className="mt-1.5 text-xs text-slate-500">
              {isCreate
                ? lockedOrganization
                  ? 'Sınıf kendi kurumunuza eklenir.'
                  : 'Kurum, sınıf oluşturulduktan sonra değiştirilemez.'
                : 'Sınıfın kurumu değiştirilemez.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-semibold tracking-wide text-slate-400 uppercase">1 · Eğitimciler</p>
            <CheckList
              id="classroom-masters"
              label="Bu sınıfa derse giren eğitimciler"
              items={masterItems}
              selected={masterIds}
              onChange={(ids) => {
                setMasterIds(ids)
                setErrors((current) => ({ ...current, master_ids: undefined }))
              }}
              searchPlaceholder="Eğitimci ara"
              emptyText={organizationId === null ? 'Bağımsız eğitimci bulunamadı.' : 'Bu kurumda eğitimci yok.'}
              isLoading={mastersQuery.isPending}
              error={errors.master_ids}
            />
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold tracking-wide text-slate-400 uppercase">2 · Öğrenciler</p>
            {organizationId !== null ? (
              <div className="mb-2 flex flex-wrap gap-1.5" role="group" aria-label="Öğrenci listesi">
                {FILTERS.map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={candidateFilter === value}
                    onClick={() => setCandidateFilter(value)}
                    className={cn(
                      'rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset transition-colors',
                      candidateFilter === value
                        ? 'bg-brand-600 text-white ring-brand-600'
                        : 'bg-white text-slate-600 ring-slate-300 hover:bg-slate-50',
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            ) : null}
            <CheckList
              id="classroom-students"
              label="Sınıftaki öğrenciler"
              items={studentItems}
              selected={studentIds}
              onChange={changeStudents}
              searchPlaceholder="Ad, okul no veya e-posta ara"
              emptyText={
                effectiveFilter === 'unassigned'
                  ? 'Kurumda sınıfı olmayan öğrenci yok.'
                  : effectiveFilter === 'all'
                    ? 'Kurumda öğrenci kaydı yok.'
                    : 'Seçili eğitimcilerin listesinde öğrenci yok.'
              }
              isLoading={!needsMaster && candidatesQuery.isPending}
              disabled={needsMaster && studentIds.length === 0}
              disabledText={
                organizationId === null
                  ? 'Öğrencileri listelemek için önce en az bir eğitimci seçin.'
                  : 'Eğitimci seçin ya da “Sınıfı olmayanlar” / “Tüm kurum” listesine geçin.'
              }
              error={errors.student_ids}
            />
            <p className="mt-1.5 text-xs text-slate-500">
              Her öğrenci bir kez listelenir; “Şu an” öğrencinin bulunduğu diğer sınıfları gösterir. Filtre değiştirmek seçimi
              bozmaz.
            </p>
            <div className="mt-3">
              <AccountAdder
                organizationId={organizationId}
                pending={pendingAccounts}
                onChange={setPendingAccounts}
                memberUserIds={memberUserIds}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
          <div>
            {!isCreate ? (
              <Button variant="ghost" className="text-rose-600 hover:bg-rose-50 hover:text-rose-700" onClick={onDelete} disabled={isBusy} isLoading={remove.isPending}>
                Sınıfı sil
              </Button>
            ) : null}
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={onClose} disabled={isBusy}>
              Vazgeç
            </Button>
            <Button type="submit" isLoading={save.isPending} disabled={isBusy}>
              {isCreate ? 'Sınıfı oluştur' : 'Değişiklikleri kaydet'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  )
}
