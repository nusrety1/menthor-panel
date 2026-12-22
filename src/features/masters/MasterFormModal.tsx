import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Modal } from '../../components/ui/Modal'
import { Select } from '../../components/ui/Select'
import { Textarea } from '../../components/ui/Textarea'
import { normalizeApiError } from '../../lib/api'
import type { MasterGender, PanelMaster, PanelMasterPayload, UserStatus } from '../../types/panel'
import { cn } from '../../utils/cn'
import { masterGenderLabels, optionsOf, userStatusOptions } from '../../utils/labels'
import { useAuth } from '../auth/useAuth'
import { useClassroomOptions } from '../classrooms/classrooms.queries'
import { useOrganizationOptions, useSubjectOptions } from '../organizations/organizations.queries'
import { useSaveMasterMutation } from './masters.queries'

const optionalInt = (min: number, max: number, message: string) =>
  z.string().refine(
    (value) => value === '' || (/^\d+$/.test(value) && Number(value) >= min && Number(value) <= max),
    { message },
  )

function schemaFor(isCreate: boolean) {
  return z.object({
    name: z.string().min(2, 'Ad en az 2 karakter olmalıdır.').max(255),
    email: z.string().min(1, 'E-posta zorunludur.').email('Geçerli bir e-posta girin.'),
    password: isCreate
      ? z.string().min(6, 'Parola en az 6 karakter olmalıdır.')
      : z.string().refine((value) => value === '' || value.length >= 6, 'Parola en az 6 karakter olmalıdır.'),
    phone: z.string().max(20),
    gender: z.string(),
    graduated_school: z.string().max(255),
    age: optionalInt(18, 100, 'Yaş 18 ile 100 arasında olmalıdır.'),
    experience_years: optionalInt(0, 60, 'Deneyim 0 ile 60 yıl arasında olmalıdır.'),
    bio: z.string().max(2000),
    status: z.enum(['active', 'passive', 'banned']),
    organization_id: z.string(),
  })
}

type MasterFormValues = z.infer<ReturnType<typeof schemaFor>>

function toDefaults(master: PanelMaster | null): MasterFormValues {
  return {
    name: master?.name ?? '',
    email: master?.email ?? '',
    password: '',
    phone: master?.phone ?? '',
    gender: master?.gender ?? '',
    graduated_school: master?.graduated_school ?? '',
    age: master?.age == null ? '' : String(master.age),
    experience_years: master?.experience_years == null ? '' : String(master.experience_years),
    bio: master?.bio ?? '',
    status: master?.status ?? 'active',
    organization_id: master?.organization ? String(master.organization.id) : '',
  }
}

const nullable = (value: string) => (value.trim() === '' ? null : value.trim())
const nullableInt = (value: string) => (value === '' ? null : Number(value))

/** Registers a new educator (e.g. for an organization) or edits an existing one. */
export function MasterFormModal({
  master,
  onClose,
  onSaved,
}: {
  master: PanelMaster | null
  onClose: () => void
  onSaved?: (master: PanelMaster) => void
}) {
  const isCreate = master === null
  const mutation = useSaveMasterMutation()
  const { data: organizations = [] } = useOrganizationOptions()
  const { isSuperAdmin, user } = useAuth()
  // Kurum yöneticisi yalnızca kendi kurumuna eğitimci ekleyebilir.
  const lockedOrganization = isSuperAdmin ? null : (user?.organization ?? null)
  const [subjectIds, setSubjectIds] = useState<number[]>(() => master?.subjects?.map((subject) => subject.id) ?? [])
  const [classroomIds, setClassroomIds] = useState<number[]>(() => master?.classrooms?.map((classroom) => classroom.id) ?? [])
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    watch,
    formState: { errors },
  } = useForm<MasterFormValues>({
    resolver: zodResolver(schemaFor(isCreate)),
    defaultValues: {
      ...toDefaults(master),
      ...(lockedOrganization ? { organization_id: String(lockedOrganization.id) } : {}),
    },
  })

  // Sınıflar eğitimcinin kurumuna göre listelenir (kurumsuz eğitimci için bağımsız sınıflar).
  const organizationValue = watch('organization_id')
  const organizationId = lockedOrganization
    ? lockedOrganization.id
    : organizationValue === ''
      ? null
      : Number(organizationValue)
  const { data: classrooms = [], isPending: classroomsLoading } = useClassroomOptions(organizationId)
  // Branşlar eğitimcinin kurumunun verdiği derslerden seçilir (kurumsuz eğitimci: tüm dersler).
  const { data: subjects = [], isPending: subjectsLoading } = useSubjectOptions(organizationId)
  const offeredSubjectIds = new Set(subjects.map((subject) => subject.id))
  const droppedSubjects = subjectsLoading
    ? []
    : (master?.subjects ?? []).filter((subject) => subjectIds.includes(subject.id) && !offeredSubjectIds.has(subject.id))

  // Kurum değişince eski kurumun sınıfları seçimden düşer.
  const previousOrganization = useRef(organizationId)
  useEffect(() => {
    if (previousOrganization.current !== organizationId) {
      previousOrganization.current = organizationId
      setClassroomIds([])
    }
  }, [organizationId])

  const toggleClassroom = (classroomId: number) =>
    setClassroomIds((current) =>
      current.includes(classroomId) ? current.filter((id) => id !== classroomId) : [...current, classroomId],
    )

  const toggleSubject = (subjectId: number) =>
    setSubjectIds((current) =>
      current.includes(subjectId) ? current.filter((id) => id !== subjectId) : [...current, subjectId],
    )

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)

    const payload: PanelMasterPayload = {
      name: values.name,
      email: values.email,
      phone: nullable(values.phone),
      gender: (nullable(values.gender) as MasterGender | null),
      graduated_school: nullable(values.graduated_school),
      age: nullableInt(values.age),
      experience_years: nullableInt(values.experience_years),
      bio: nullable(values.bio),
      status: values.status as UserStatus,
      organization_id: lockedOrganization
        ? lockedOrganization.id
        : values.organization_id === ''
          ? null
          : Number(values.organization_id),
      // Kurumun vermediği branşlar (ör. kurum değişince) gönderilmez.
      subjects: subjectsLoading ? subjectIds : subjectIds.filter((id) => offeredSubjectIds.has(id)),
      classroom_ids: classroomIds,
    }

    if (values.password !== '') {
      payload.password = values.password
    }

    try {
      const saved = await mutation.mutateAsync({ masterId: master?.id ?? null, payload })
      onSaved?.(saved)
      onClose()
    } catch (error) {
      const normalized = normalizeApiError(error)
      setFormError(normalized.message)

      for (const [field, messages] of Object.entries(normalized.fieldErrors)) {
        if (field in toDefaults(null)) {
          setError(field as keyof MasterFormValues, { type: 'server', message: messages[0] })
        }
      }
    }
  })

  return (
    <Modal
      onClose={onClose}
      title={isCreate ? 'Yeni eğitimci kaydı' : 'Eğitimciyi düzenle'}
      description={isCreate ? 'Eğitimci bu e-posta ve parolayla uygulamaya giriş yapar.' : master.email}
      size="lg"
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError ? <Alert>{formError}</Alert> : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input id="master-name" label="Ad Soyad" error={errors.name?.message} {...register('name')} />
          <Input id="master-email" type="email" label="E-posta" autoComplete="off" error={errors.email?.message} {...register('email')} />
          <Input
            id="master-password"
            type="password"
            autoComplete="new-password"
            label={isCreate ? 'Parola' : 'Yeni parola (değiştirmek için)'}
            error={errors.password?.message}
            {...register('password')}
          />
          <Input id="master-phone" label="Telefon" error={errors.phone?.message} {...register('phone')} />
          <Select
            id="master-organization"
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
          <div>
            <Select id="master-status" label="Durum" error={errors.status?.message} {...register('status')}>
              {userStatusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
            {master && !master.email_verified_at ? (
              <p className="mt-1 text-xs text-slate-500">
                E-postası doğrulanmadığı için hesap pasif. “Aktif” seçersen e-posta da doğrulanmış sayılır.
              </p>
            ) : null}
          </div>
          <Select id="master-gender" label="Cinsiyet" {...register('gender')}>
            <option value="">Belirtilmedi</option>
            {optionsOf(masterGenderLabels).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <Input id="master-school" label="Mezun olduğu okul" error={errors.graduated_school?.message} {...register('graduated_school')} />
          <Input id="master-age" type="number" label="Yaş" error={errors.age?.message} {...register('age')} />
          <Input id="master-experience" type="number" label="Deneyim (yıl)" error={errors.experience_years?.message} {...register('experience_years')} />
        </div>

        {!isCreate ? (
          <p className="text-xs text-slate-500">
            Kurum değiştirildiğinde eğitimcinin öğrenci listesi, sınavları ve sınav kağıtları da yeni kuruma taşınır.
          </p>
        ) : null}

        <div>
          <p className="mb-1.5 text-sm font-medium text-slate-700">Branşlar</p>
          <div className="flex flex-wrap gap-1.5">
            {subjects.map((subject) => {
              const isSelected = subjectIds.includes(subject.id)

              return (
                <button
                  key={subject.id}
                  type="button"
                  onClick={() => toggleSubject(subject.id)}
                  aria-pressed={isSelected}
                  className={cn(
                    'rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset transition-colors',
                    isSelected
                      ? 'bg-brand-600 text-white ring-brand-600'
                      : 'bg-white text-slate-600 ring-slate-300 hover:bg-slate-50',
                  )}
                >
                  {subject.name}
                </button>
              )
            })}
            {subjects.length === 0 ? <span className="text-sm text-slate-400">Ders bulunamadı.</span> : null}
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            {organizationId !== null ? 'Yalnızca kurumun verdiği dersler listelenir.' : 'Kuruma bağlı olmayan eğitimci tüm derslerden seçebilir.'}
          </p>
          {droppedSubjects.length > 0 ? (
            <p className="mt-1 text-xs text-amber-700">
              Kurumun vermediği branşlar kayıtta kaldırılacak: {droppedSubjects.map((subject) => subject.name).join(', ')}.
            </p>
          ) : null}
        </div>

        <div>
          <p className="mb-1.5 text-sm font-medium text-slate-700">Sınıflar</p>
          <div className="flex flex-wrap gap-1.5">
            {classrooms.map((classroom) => {
              const isSelected = classroomIds.includes(classroom.id)

              return (
                <button
                  key={classroom.id}
                  type="button"
                  onClick={() => toggleClassroom(classroom.id)}
                  aria-pressed={isSelected}
                  className={cn(
                    'rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset transition-colors',
                    isSelected
                      ? 'bg-emerald-600 text-white ring-emerald-600'
                      : 'bg-white text-slate-600 ring-slate-300 hover:bg-slate-50',
                  )}
                >
                  {classroom.name}
                </button>
              )
            })}
            {!classroomsLoading && classrooms.length === 0 ? (
              <span className="text-sm text-slate-400">
                {organizationId === null ? 'Bağımsız sınıf yok.' : 'Bu kurumda henüz sınıf yok.'}
              </span>
            ) : null}
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            Eğitimci seçtiğiniz sınıfların tüm öğrencilerini uygulamada görür. Sınıfları Sınıflar sayfasından da yönetebilirsiniz.
          </p>
        </div>

        <Textarea id="master-bio" label="Hakkında" rows={3} error={errors.bio?.message} {...register('bio')} />

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose} disabled={mutation.isPending}>
            Vazgeç
          </Button>
          <Button type="submit" isLoading={mutation.isPending}>
            {isCreate ? 'Kaydet' : 'Değişiklikleri kaydet'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
