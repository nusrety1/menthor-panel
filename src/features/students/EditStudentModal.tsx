import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Modal } from '../../components/ui/Modal'
import { Select } from '../../components/ui/Select'
import { normalizeApiError } from '../../lib/api'
import type {
  EducationLevel,
  PanelStudentDetail,
  PanelStudentUpdatePayload,
} from '../../types/panel'
import { educationLevelOptions, userStatusOptions } from '../../utils/labels'
import { useUpdateStudentMutation } from './students.queries'

const editStudentSchema = z.object({
  name: z
    .string()
    .min(2, 'Ad en az 2 karakter olmalıdır.')
    .max(255, 'Ad en fazla 255 karakter olabilir.'),
  email: z
    .string()
    .min(1, 'E-posta adresi zorunludur.')
    .email('Geçerli bir e-posta adresi girin.'),
  age: z.string().refine(
    (value) => value === '' || (/^\d+$/.test(value) && Number(value) >= 5 && Number(value) <= 100),
    { message: 'Yaş 5 ile 100 arasında bir sayı olmalıdır.' },
  ),
  education_level: z.string(),
  status: z.enum(['active', 'passive', 'banned']),
})

type EditStudentFormValues = z.infer<typeof editStudentSchema>

const fieldMap: Record<string, keyof EditStudentFormValues> = {
  name: 'name',
  email: 'email',
  age: 'age',
  education_level: 'education_level',
  status: 'status',
}

function toDefaultValues(student: PanelStudentDetail): EditStudentFormValues {
  return {
    name: student.name,
    email: student.email,
    age: student.age === null ? '' : String(student.age),
    education_level: student.education_level ?? '',
    status: student.status,
  }
}

export function EditStudentModal({
  student,
  onClose,
}: {
  student: PanelStudentDetail
  onClose: () => void
}) {
  const mutation = useUpdateStudentMutation()
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<EditStudentFormValues>({
    resolver: zodResolver(editStudentSchema),
    defaultValues: toDefaultValues(student),
  })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)

    const payload: PanelStudentUpdatePayload = {
      name: values.name,
      email: values.email,
      status: values.status,
    }

    if (values.age !== '') {
      payload.age = Number(values.age)
    }

    if (values.education_level !== '') {
      payload.education_level = values.education_level as EducationLevel
    }

    try {
      await mutation.mutateAsync({ studentId: student.id, payload })
      onClose()
    } catch (error) {
      const normalized = normalizeApiError(error)
      setFormError(normalized.message)

      for (const [field, messages] of Object.entries(normalized.fieldErrors)) {
        const key = fieldMap[field]

        if (key) {
          setError(key, { type: 'server', message: messages[0] })
        }
      }
    }
  })

  return (
    <Modal onClose={onClose} title="Öğrenciyi düzenle" description={student.email}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError ? <Alert>{formError}</Alert> : null}

        <Input
          id="edit-name"
          label="Ad Soyad"
          autoComplete="off"
          error={errors.name?.message}
          {...register('name')}
        />

        <Input
          id="edit-email"
          type="email"
          label="E-posta"
          autoComplete="off"
          error={errors.email?.message}
          {...register('email')}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            id="edit-age"
            type="number"
            inputMode="numeric"
            min={5}
            max={100}
            label="Yaş"
            error={errors.age?.message}
            {...register('age')}
          />

          <Select
            id="edit-education"
            label="Sınıf / Hedef"
            error={errors.education_level?.message}
            {...register('education_level')}
          >
            <option value="">Belirtilmedi</option>
            {educationLevelOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>

        <Select id="edit-status" label="Durum" error={errors.status?.message} {...register('status')}>
          {userStatusOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose} disabled={mutation.isPending}>
            Vazgeç
          </Button>
          <Button type="submit" isLoading={mutation.isPending}>
            Kaydet
          </Button>
        </div>
      </form>
    </Modal>
  )
}
