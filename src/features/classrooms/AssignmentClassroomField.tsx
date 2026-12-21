import { Select } from '../../components/ui/Select'
import type { OrganizationRef } from '../../types/panel'
import { useClassroomOptions, useClassroomsQuery } from './classrooms.queries'

interface AssigningMaster {
  id: number
  organization: OrganizationRef | null
}

/**
 * The classrooms a student assigned to the educator may join: the
 * organization's classrooms (one is required once there are any), or, for an
 * independent educator, the classrooms they teach (optional).
 */
export function useAssignmentClassrooms(master: AssigningMaster | null) {
  const organizationId = master?.organization?.id ?? null
  const organizationQuery = useClassroomOptions(organizationId, master !== null && organizationId !== null)
  const independentQuery = useClassroomsQuery({
    page: 1,
    per_page: 100,
    master_id: master && organizationId === null ? String(master.id) : undefined,
    organization_id: 'none',
  })

  const options =
    master === null ? [] : organizationId !== null ? (organizationQuery.data ?? []) : (independentQuery.data?.data ?? [])
  const isLoading = master !== null && (organizationId !== null ? organizationQuery.isPending : independentQuery.isPending)

  return { options, isLoading, required: organizationId !== null && options.length > 0 }
}

export function AssignmentClassroomField({
  id,
  master,
  classrooms,
  value,
  onChange,
  error,
}: {
  id: string
  master: AssigningMaster
  classrooms: ReturnType<typeof useAssignmentClassrooms>
  value: number | null
  onChange: (value: number | null) => void
  error?: string
}) {
  const organization = master.organization

  return (
    <div>
      <Select
        id={id}
        label={classrooms.required ? 'Sınıf' : 'Sınıf (isteğe bağlı)'}
        value={value === null ? '' : String(value)}
        onChange={(event) => onChange(event.target.value === '' ? null : Number(event.target.value))}
        disabled={classrooms.isLoading || classrooms.options.length === 0}
        error={error}
      >
        <option value="">
          {classrooms.isLoading ? 'Sınıflar yükleniyor…' : classrooms.options.length === 0 ? 'Sınıf yok' : 'Sınıf seçin'}
        </option>
        {classrooms.options.map((classroom) => (
          <option key={classroom.id} value={classroom.id}>
            {classroom.name} · {classroom.students_count ?? 0} öğrenci
          </option>
        ))}
      </Select>
      <p className="mt-1.5 text-xs text-slate-500">
        {organization
          ? classrooms.options.length > 0 || classrooms.isLoading
            ? `Öğrenci hesabı ${organization.name} kurumuna dahil edilir ve seçilen sınıfa eklenir.`
            : `Öğrenci hesabı ${organization.name} kurumuna dahil edilir. Kurumda henüz sınıf yok; Sınıflar sayfasından ekleyebilirsiniz.`
          : 'Bağımsız eğitimci: öğrenciyi eğitimcinin kendi sınıflarından birine ekleyebilirsiniz.'}
      </p>
    </div>
  )
}
