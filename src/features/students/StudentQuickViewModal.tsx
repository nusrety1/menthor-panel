import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { ListStatus } from '../../components/ui/ListStatus'
import { Modal } from '../../components/ui/Modal'
import { formatDate, formatNumber, formatPercentage, formatText } from '../../utils/format'
import {
  educationLevelLabels,
  labelFor,
  masteryLevelLabels,
  masteryLevelTones,
  userStatusLabels,
  userStatusTones,
} from '../../utils/labels'
import { useStudentDetailQuery } from './students.queries'

/** A student's summary in a modal, with a link to the full profile. */
export function StudentQuickViewModal({ studentId, onClose }: { studentId: number; onClose: () => void }) {
  const { data: student, isPending, isError, error } = useStudentDetailQuery(studentId)

  return (
    <Modal
      onClose={onClose}
      title={student?.name ?? 'Öğrenci'}
      description={student?.email}
      size="lg"
      headerAction={
        <Link
          to={`/students/${studentId}`}
          className="rounded-lg px-3 py-1.5 text-sm font-medium text-brand-700 hover:bg-brand-50"
        >
          Profili aç
        </Link>
      }
    >
      <ListStatus isPending={isPending} isError={isError} error={error} isEmpty={false} emptyTitle="" loadingLabel="Öğrenci yükleniyor…">
        {student ? (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-1.5">
              <Badge tone={userStatusTones[student.status]}>{labelFor(userStatusLabels, student.status)}</Badge>
              {student.email_verified_at ? null : <Badge tone="warning">E-posta doğrulanmadı</Badge>}
              {student.organization ? <Badge tone="brand">{student.organization.name}</Badge> : null}
              {student.classrooms.map((classroom) => (
                <Badge key={classroom.id}>Sınıf: {classroom.name}</Badge>
              ))}
              {!student.organization && student.masters.length === 0 && student.classrooms.length === 0 ? (
                <Badge>Bağımsız kullanıcı</Badge>
              ) : null}
            </div>

            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4">
              <Info label="Seviye / Hedef" value={labelFor(educationLevelLabels, student.education_level)} />
              <Info label="Yaş" value={formatText(student.age)} />
              <Info label="Kayıt" value={formatDate(student.created_at)} />
              <Info label="Görüşme" value={formatNumber(student.stats.conversations)} />
              <Info label="Sınav" value={formatNumber(student.stats.exams)} />
              <Info label="Sınav kağıdı" value={formatNumber(student.stats.papers)} />
              <Info label="Cevaplanan soru" value={formatNumber(student.stats.questions_answered)} />
              <Info label="Doğruluk" value={formatPercentage(student.stats.questions_correct, student.stats.questions_answered)} />
            </dl>

            <div>
              <h3 className="mb-2 text-sm font-semibold text-slate-900">Eğitimcileri</h3>
              {student.masters.length === 0 ? (
                <p className="text-sm text-slate-500">Herhangi bir eğitimciye bağlı değil.</p>
              ) : (
                <ul className="space-y-1 text-sm">
                  {student.masters.map((master) => (
                    <li key={master.roster_id}>
                      <Link to={`/masters/${master.id}?tab=students`} className="text-emerald-700 hover:text-emerald-800">
                        {master.name}
                      </Link>
                      <span className="text-slate-500"> · Okul no {master.student_number}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {student.topics.length > 0 ? (
              <div>
                <h3 className="mb-2 text-sm font-semibold text-slate-900">En güçlü konular</h3>
                <div className="flex flex-wrap gap-1.5">
                  {student.topics.slice(0, 8).map((item) => (
                    <Badge key={item.topic.id} tone={masteryLevelTones[item.level]}>
                      {item.topic.name} · {item.score} ({labelFor(masteryLevelLabels, item.level)})
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </ListStatus>
    </Modal>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-slate-400">{label}</dt>
      <dd className="text-slate-800">{value}</dd>
    </div>
  )
}
