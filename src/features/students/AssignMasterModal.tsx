import { useState, type FormEvent } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Modal } from '../../components/ui/Modal'
import { SearchInput } from '../../components/ui/SearchInput'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { normalizeApiError } from '../../lib/api'
import type { OrganizationRef, PanelMaster } from '../../types/panel'
import { cn } from '../../utils/cn'
import { AssignmentClassroomField, useAssignmentClassrooms } from '../classrooms/AssignmentClassroomField'
import { useAddRosterStudentMutation, useMasterOptions } from '../masters/masters.queries'

/**
 * Assigns a student account to an educator by adding it to their roster. An
 * educator of an organization brings the account into the organization and
 * one of its classrooms; an account of another organization cannot be assigned.
 */
export function AssignMasterModal({
  student,
  onClose,
}: {
  student: { id: number; name: string; organization?: OrganizationRef | null }
  onClose: () => void
}) {
  const [search, setSearch] = useState('')
  const debounced = useDebouncedValue(search, 300)
  const { data: allMasters = [], isFetching } = useMasterOptions(debounced)
  // A student of an organization can only join that organization's educators
  // (or an independent one): the others are not offered at all.
  const masters = allMasters.filter(
    (option) => !student.organization || !option.organization || option.organization.id === student.organization.id,
  )
  const mutation = useAddRosterStudentMutation()

  const [master, setMaster] = useState<PanelMaster | null>(null)
  const [studentNumber, setStudentNumber] = useState('')
  const [classroomId, setClassroomId] = useState<number | null>(null)
  const assigningMaster = master ? { id: master.id, organization: master.organization ?? null } : null
  const classrooms = useAssignmentClassrooms(assigningMaster)
  const studentOrganization = student.organization ?? null
  const organizationConflict =
    master?.organization && studentOrganization && master.organization.id !== studentOrganization.id
      ? `${student.name} ${studentOrganization.name} kurumuna bağlı; ${master.organization.name} eğitimcisine atanamaz. Önce öğrencinin kurumunu değiştirin.`
      : null

  const pickMaster = (option: PanelMaster | null) => {
    setMaster(option)
    setClassroomId(null)
  }
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)

    const nextErrors: Record<string, string> = {}

    if (!master) {
      nextErrors.master = 'Bir eğitimci seçin.'
    }

    if (studentNumber.trim() === '') {
      nextErrors.student_number = 'Okul numarası zorunludur.'
    }

    if (classrooms.required && classroomId === null) {
      nextErrors.classroom_id = 'Öğrenciyi kurumdaki bir sınıfa ekleyin.'
    }

    setErrors(nextErrors)

    if (!master || organizationConflict || Object.keys(nextErrors).length > 0) {
      return
    }

    try {
      await mutation.mutateAsync({
        masterId: master.id,
        payload: { user_id: student.id, name: student.name, student_number: studentNumber.trim(), classroom_id: classroomId },
      })
      onClose()
    } catch (error) {
      const normalized = normalizeApiError(error)
      setFormError(normalized.message)
      setErrors(Object.fromEntries(Object.entries(normalized.fieldErrors).map(([key, value]) => [key, value[0]])))
    }
  }

  return (
    <Modal onClose={onClose} title="Eğitimciye ata" description={student.name}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError ? <Alert>{formError}</Alert> : null}

        <div>
          <p className="mb-1.5 text-sm font-medium text-slate-700">Eğitimci</p>
          {master ? (
            <div className="flex items-center justify-between gap-3 rounded-lg bg-emerald-50 px-3 py-2 ring-1 ring-emerald-200">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900">{master.name}</p>
                <p className="truncate text-xs text-slate-500">
                  {master.email}
                  {master.organization ? ` · ${master.organization.name}` : ''}
                </p>
              </div>
              <button type="button" onClick={() => pickMaster(null)} className="text-xs font-medium text-emerald-700">
                Değiştir
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <SearchInput id="master-picker" placeholder="Eğitimci ara" value={search} onChange={setSearch} />
              <div className="max-h-56 overflow-y-auto rounded-lg ring-1 ring-slate-200">
                {masters.length === 0 ? (
                  <p className="px-3 py-3 text-sm text-slate-500">{isFetching ? 'Aranıyor…' : 'Eğitimci bulunamadı.'}</p>
                ) : null}
                {masters.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => pickMaster(option)}
                    className={cn('block w-full border-b border-slate-100 px-3 py-2 text-left last:border-0 hover:bg-slate-50')}
                  >
                    <span className="block text-sm font-medium text-slate-900">{option.name}</span>
                    <span className="block text-xs text-slate-500">
                      {option.email}
                      {option.organization ? ` · ${option.organization.name}` : ''}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {errors.master ? <p className="mt-1.5 text-sm text-rose-600">{errors.master}</p> : null}
          {errors.user_id ? <p className="mt-1.5 text-sm text-rose-600">{errors.user_id}</p> : null}
          {organizationConflict ? <p className="mt-1.5 text-sm text-rose-600">{organizationConflict}</p> : null}
        </div>

        {assigningMaster && !organizationConflict ? (
          <AssignmentClassroomField
            id="assign-classroom"
            master={assigningMaster}
            classrooms={classrooms}
            value={classroomId}
            onChange={setClassroomId}
            error={errors.classroom_id}
          />
        ) : null}

        <Input
          id="assign-number"
          label="Okul numarası"
          value={studentNumber}
          onChange={(event) => setStudentNumber(event.target.value)}
          error={errors.student_number}
        />

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose} disabled={mutation.isPending}>
            Vazgeç
          </Button>
          <Button type="submit" isLoading={mutation.isPending} disabled={organizationConflict !== null}>
            Ata
          </Button>
        </div>
      </form>
    </Modal>
  )
}
