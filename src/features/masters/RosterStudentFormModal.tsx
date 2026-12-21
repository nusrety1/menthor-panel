import { useState, type FormEvent } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Modal } from '../../components/ui/Modal'
import { normalizeApiError } from '../../lib/api'
import type { OrganizationRef, PanelRosterStudent, PanelStudent } from '../../types/panel'
import { AssignmentClassroomField, useAssignmentClassrooms } from '../classrooms/AssignmentClassroomField'
import { UserPicker } from '../students/UserPicker'
import { useAddRosterStudentMutation, useUpdateRosterStudentMutation } from './masters.queries'

type PickedUser = Pick<PanelStudent, 'id' | 'name' | 'email'>

/**
 * Adds a student to an educator's roster or edits a roster entry. The entry can
 * be linked to an app account, so the student's papers and grades appear on
 * their profile too.
 */
export function RosterStudentFormModal({
  masterId,
  masterName,
  masterOrganization = null,
  student,
  presetUser,
  onClose,
}: {
  masterId: number
  masterName?: string
  /** The educator's organization: the added student joins it and one of its classrooms. */
  masterOrganization?: OrganizationRef | null
  student: PanelRosterStudent | null
  presetUser?: PickedUser
  onClose: () => void
}) {
  const isCreate = student === null
  const addMutation = useAddRosterStudentMutation()
  const updateMutation = useUpdateRosterStudentMutation()
  const isPending = addMutation.isPending || updateMutation.isPending

  const [name, setName] = useState(student?.name ?? presetUser?.name ?? '')
  const [studentNumber, setStudentNumber] = useState(student?.student_number ?? '')
  const [user, setUser] = useState<PickedUser | null>(student?.user ?? presetUser ?? null)
  const [classroomId, setClassroomId] = useState<number | null>(null)
  const classrooms = useAssignmentClassrooms(isCreate ? { id: masterId, organization: masterOrganization } : null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)

    const nextErrors: Record<string, string> = {}

    if (!user && name.trim().length < 2) {
      nextErrors.name = 'Ad en az 2 karakter olmalıdır.'
    }

    if (studentNumber.trim() === '') {
      nextErrors.student_number = 'Okul numarası zorunludur.'
    }

    if (isCreate && classrooms.required && classroomId === null) {
      nextErrors.classroom_id = 'Öğrenciyi kurumdaki bir sınıfa ekleyin.'
    }

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    const payload = {
      name: name.trim() === '' ? null : name.trim(),
      student_number: studentNumber.trim(),
      user_id: user?.id ?? null,
    }

    try {
      if (isCreate) {
        await addMutation.mutateAsync({ masterId, payload: { ...payload, classroom_id: classroomId } })
      } else {
        await updateMutation.mutateAsync({
          studentId: student.id,
          payload: { ...payload, name: payload.name ?? student.name },
        })
      }

      onClose()
    } catch (error) {
      const normalized = normalizeApiError(error)
      setFormError(normalized.message)
      setErrors(Object.fromEntries(Object.entries(normalized.fieldErrors).map(([key, value]) => [key, value[0]])))
    }
  }

  return (
    <Modal
      onClose={onClose}
      title={isCreate ? 'Eğitimciye öğrenci ata' : 'Öğrenci kaydını düzenle'}
      description={masterName}
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError ? <Alert>{formError}</Alert> : null}

        <div>
          <p className="mb-1.5 text-sm font-medium text-slate-700">Uygulama hesabı (isteğe bağlı)</p>
          <UserPicker
            selected={user}
            onSelect={(picked) => {
              setUser(picked)

              if (picked && name.trim() === '') {
                setName(picked.name)
              }
            }}
          />
          {errors.user_id ? <p className="mt-1.5 text-sm text-rose-600">{errors.user_id}</p> : null}
          <p className="mt-1.5 text-xs text-slate-500">
            Hesaba bağlanan öğrencinin sınav kağıtları ve notları kendi profilinde de görünür.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            id="roster-name"
            label="Ad Soyad"
            value={name}
            onChange={(event) => setName(event.target.value)}
            error={errors.name}
          />
          <Input
            id="roster-number"
            label="Okul numarası"
            value={studentNumber}
            onChange={(event) => setStudentNumber(event.target.value)}
            error={errors.student_number}
          />
        </div>

        {isCreate ? (
          <AssignmentClassroomField
            id="roster-classroom"
            master={{ id: masterId, organization: masterOrganization }}
            classrooms={classrooms}
            value={classroomId}
            onChange={setClassroomId}
            error={errors.classroom_id}
          />
        ) : null}

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose} disabled={isPending}>
            Vazgeç
          </Button>
          <Button type="submit" isLoading={isPending}>
            {isCreate ? 'Ata' : 'Kaydet'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
