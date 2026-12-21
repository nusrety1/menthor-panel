import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Modal } from '../../components/ui/Modal'
import { Select } from '../../components/ui/Select'
import { normalizeApiError } from '../../lib/api'
import type { EducationLevel } from '../../types/panel'
import { educationLevelOptions } from '../../utils/labels'
import { useAuth } from '../auth/useAuth'
import { useClassroomOptions } from '../classrooms/classrooms.queries'
import { useOrganizationOptions } from '../organizations/organizations.queries'
import { useCreateStudentMutation } from './students.queries'

const schema = z
  .object({
    name: z.string().min(2, 'Ad en az 2 karakter olmalıdır.').max(255),
    email: z.string().min(1, 'E-posta zorunludur.').email('Geçerli bir e-posta girin.'),
    password: z.string().min(6, 'Parola en az 6 karakter olmalıdır.'),
    age: z.string().refine(
      (value) => value === '' || (/^\d+$/.test(value) && Number(value) >= 5 && Number(value) <= 100),
      { message: 'Yaş 5 ile 100 arasında bir sayı olmalıdır.' },
    ),
    education_level: z.string(),
    organization_id: z.string(),
    classroom_id: z.string(),
    student_number: z.string().max(60, 'Okul numarası en fazla 60 karakter olabilir.'),
  })
  .refine((values) => values.classroom_id === '' || values.student_number.trim() !== '', {
    path: ['student_number'],
    message: 'Sınıfa eklenen öğrencinin okul numarası zorunludur.',
  })

type Values = z.infer<typeof schema>

const FIELDS = ['name', 'email', 'password', 'age', 'education_level', 'organization_id', 'classroom_id', 'student_number'] as const

/**
 * Creates a student app account (e.g. for an organization's students),
 * optionally straight into one of the organization's classrooms.
 */
export function CreateStudentModal({ onClose }: { onClose: () => void }) {
  const mutation = useCreateStudentMutation()
  const navigate = useNavigate()
  const { data: organizations = [] } = useOrganizationOptions()
  const { isSuperAdmin, user } = useAuth()
  // Kurum yöneticisi yalnızca kendi kurumuna öğrenci ekleyebilir.
  const lockedOrganization = isSuperAdmin ? null : (user?.organization ?? null)
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    watch,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      age: '',
      education_level: '',
      organization_id: lockedOrganization ? String(lockedOrganization.id) : '',
      classroom_id: '',
      student_number: '',
    },
  })

  const organizationValue = watch('organization_id')
  const classroomValue = watch('classroom_id')
  const organizationId = lockedOrganization ? lockedOrganization.id : organizationValue === '' ? null : Number(organizationValue)

  // Sınıflar seçili kuruma göre listelenir (kurum yoksa bağımsız eğitimci sınıfları).
  const { data: classrooms = [], isPending: classroomsLoading } = useClassroomOptions(organizationId)

  // Kurum değişince önceki kurumun sınıfı seçili kalmasın.
  useEffect(() => {
    setValue('classroom_id', '')
  }, [organizationId, setValue])

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)

    try {
      const hasClassroom = values.classroom_id !== ''
      const student = await mutation.mutateAsync({
        name: values.name,
        email: values.email,
        password: values.password,
        age: values.age === '' ? null : Number(values.age),
        education_level: values.education_level === '' ? null : (values.education_level as EducationLevel),
        organization_id: organizationId,
        classroom_id: hasClassroom ? Number(values.classroom_id) : null,
        student_number: hasClassroom ? values.student_number.trim() : null,
      })
      onClose()
      navigate(`/students/${student.id}`)
    } catch (error) {
      const normalized = normalizeApiError(error)
      setFormError(normalized.message)

      for (const [field, messages] of Object.entries(normalized.fieldErrors)) {
        if ((FIELDS as readonly string[]).includes(field)) {
          setError(field as keyof Values, { type: 'server', message: messages[0] })
        }
      }
    }
  })

  return (
    <Modal onClose={onClose} title="Yeni öğrenci hesabı" description="Öğrenci bu e-posta ve parolayla uygulamaya giriş yapar.">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError ? <Alert>{formError}</Alert> : null}
        <Input id="new-name" label="Ad Soyad" error={errors.name?.message} {...register('name')} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input id="new-email" type="email" autoComplete="off" label="E-posta" error={errors.email?.message} {...register('email')} />
          <Input id="new-password" type="password" autoComplete="new-password" label="Parola" error={errors.password?.message} {...register('password')} />
          <Input id="new-age" type="number" label="Yaş" error={errors.age?.message} {...register('age')} />
          <Select id="new-education" label="Seviye / Hedef" error={errors.education_level?.message} {...register('education_level')}>
            <option value="">Belirtilmedi</option>
            {educationLevelOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Select
            id="new-organization"
            label="Kurum"
            disabled={lockedOrganization !== null}
            error={errors.organization_id?.message}
            {...register('organization_id')}
          >
            {lockedOrganization ? (
              <option value={lockedOrganization.id}>{lockedOrganization.name}</option>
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
          {lockedOrganization ? (
            <p className="mt-1.5 text-xs text-slate-500">Öğrenci kendi kurumunuza eklenir.</p>
          ) : null}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Select
              id="new-classroom"
              label="Sınıf"
              disabled={classroomsLoading}
              error={errors.classroom_id?.message}
              {...register('classroom_id')}
            >
              <option value="">Sınıf seçilmedi</option>
              {classrooms.map((classroom) => (
                <option key={classroom.id} value={classroom.id}>
                  {classroom.name}
                </option>
              ))}
            </Select>
            <p className="mt-1.5 text-xs text-slate-500">
              {classrooms.length === 0 && !classroomsLoading
                ? organizationId === null
                  ? 'Bağımsız eğitimcilere ait sınıf yok.'
                  : 'Bu kurumda henüz sınıf yok; Sınıflar sayfasından ekleyebilirsiniz.'
                : 'Sınıfın eğitimcileri öğrenciyi uygulamada görür.'}
            </p>
          </div>
          {classroomValue !== '' ? (
            <Input
              id="new-student-number"
              label="Okul numarası"
              autoComplete="off"
              error={errors.student_number?.message}
              {...register('student_number')}
            />
          ) : null}
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose} disabled={mutation.isPending}>
            Vazgeç
          </Button>
          <Button type="submit" isLoading={mutation.isPending}>
            Oluştur
          </Button>
        </div>
      </form>
    </Modal>
  )
}
