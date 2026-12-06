import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Alert } from '../../components/ui/Alert'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { ScoreBar } from '../../components/ui/ScoreBar'
import { Spinner } from '../../components/ui/Spinner'
import { StatCard } from '../../components/ui/StatCard'
import { TableWrapper, Td, Th } from '../../components/ui/Table'
import { ArrowLeftIcon } from '../../components/ui/icons'
import { getErrorStatus, normalizeApiError } from '../../lib/api'
import {
  formatDate,
  formatNumber,
  formatPercentage,
  formatText,
} from '../../utils/format'
import {
  educationLevelLabels,
  errorReasonLabels,
  errorReasonOrder,
  labelFor,
  masteryLevelLabels,
  masteryLevelTones,
  userStatusLabels,
  userStatusTones,
} from '../../utils/labels'
import { useStudentDetailQuery } from './students.queries'
import { EditStudentModal } from './EditStudentModal'

function initialsOf(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase()
}

function BackLink() {
  return (
    <Link
      to="/students"
      className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
    >
      <ArrowLeftIcon />
      Öğrenci listesi
    </Link>
  )
}

export function StudentDetailPage() {
  const { studentId } = useParams<{ studentId: string }>()
  const parsedId = Number(studentId)
  const isValidId = Number.isInteger(parsedId) && parsedId > 0

  const { data: student, isPending, isError, error } = useStudentDetailQuery(
    isValidId ? parsedId : null,
  )
  const [isEditOpen, setEditOpen] = useState(false)

  if (!isValidId) {
    return (
      <div className="space-y-5">
        <BackLink />
        <Alert>Geçersiz öğrenci kaydı.</Alert>
      </div>
    )
  }

  if (isPending) {
    return (
      <div className="space-y-5">
        <BackLink />
        <Card>
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
            <Spinner className="size-5 text-brand-600" />
            Öğrenci bilgileri yükleniyor…
          </div>
        </Card>
      </div>
    )
  }

  if (isError || !student) {
    const notFound = getErrorStatus(error) === 404

    return (
      <div className="space-y-5">
        <BackLink />
        <Alert>
          {notFound ? 'Öğrenci bulunamadı.' : normalizeApiError(error).message}
        </Alert>
      </div>
    )
  }

  const { stats, topics } = student

  return (
    <div className="space-y-5">
      <BackLink />

      <Card className="p-5">
        <div className="flex items-start gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-100 text-base font-semibold text-brand-700">
            {initialsOf(student.name)}
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-slate-900">{student.name}</h2>
              <Badge tone={userStatusTones[student.status]}>
                {labelFor(userStatusLabels, student.status)}
              </Badge>
              {student.email_verified_at ? null : (
                <Badge tone="warning">E-posta doğrulanmadı</Badge>
              )}
            </div>
            <p className="mt-0.5 truncate text-sm text-slate-500">{student.email}</p>

            <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-xs text-slate-400">Sınıf / Hedef</dt>
                <dd className="text-slate-800">
                  {labelFor(educationLevelLabels, student.education_level)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">Yaş</dt>
                <dd className="text-slate-800">{formatText(student.age)}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">Kurum</dt>
                <dd className="text-slate-800">{student.organization?.name ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">Kayıt tarihi</dt>
                <dd className="text-slate-800">{formatDate(student.created_at)}</dd>
              </div>
            </dl>
          </div>

          <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>
            Düzenle
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Görüşme" value={formatNumber(stats.conversations)} />
        <StatCard label="Değerlendirilen konu" value={formatNumber(stats.topics)} />
        <StatCard label="Değerlendirme" value={formatNumber(stats.evaluations)} />
        <StatCard label="Cevaplanan soru" value={formatNumber(stats.questions_answered)} />
        <StatCard
          label="Doğruluk"
          value={formatPercentage(stats.questions_correct, stats.questions_answered)}
          hint={`${formatNumber(stats.questions_correct)} doğru`}
        />
      </div>

      <Card>
        <CardHeader
          title="Konu bazlı gelişim"
          description={`${formatNumber(topics.length)} konu değerlendirilmiş.`}
        />

        {topics.length === 0 ? (
          <EmptyState
            title="Henüz konu değerlendirmesi yok"
            description="Bu öğrenci için konu bazlı gelişim kaydı bulunmuyor."
          />
        ) : (
          <TableWrapper>
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <Th>Konu</Th>
                  <Th>Skor</Th>
                  <Th>Seviye</Th>
                  <Th className="text-right">Değerlendirme</Th>
                  <Th>Son değerlendirme</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topics.map((item) => {
                  const breakdown = item.error_breakdown
                  const chips = breakdown
                    ? errorReasonOrder
                        .filter((reason) => (breakdown[reason] ?? 0) > 0)
                        .map((reason) => ({ reason, count: breakdown[reason] }))
                    : []

                  return (
                    <tr key={item.topic.id} className="transition-colors hover:bg-slate-50">
                      <Td>
                        <p className="font-medium text-slate-900">{item.topic.name}</p>
                        <p className="text-xs text-slate-500">
                          {item.topic.subject?.name ?? '—'}
                        </p>
                        {chips.length > 0 ? (
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {chips.map(({ reason, count }) => (
                              <span
                                key={reason}
                                className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600"
                              >
                                {errorReasonLabels[reason]} · {count}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </Td>
                      <Td>
                        <ScoreBar score={item.score} level={item.level} />
                      </Td>
                      <Td>
                        <Badge tone={masteryLevelTones[item.level]}>
                          {labelFor(masteryLevelLabels, item.level)}
                        </Badge>
                      </Td>
                      <Td className="text-right tabular-nums">
                        {formatNumber(item.evaluations_count)}
                      </Td>
                      <Td className="whitespace-nowrap text-slate-500">
                        {formatDate(item.last_evaluated_at)}
                      </Td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </TableWrapper>
        )}
      </Card>

      {isEditOpen ? (
        <EditStudentModal student={student} onClose={() => setEditOpen(false)} />
      ) : null}
    </div>
  )
}
