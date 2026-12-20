import { Badge } from '../../components/ui/Badge'
import { ListStatus } from '../../components/ui/ListStatus'
import { Modal } from '../../components/ui/Modal'
import { formatDateTime, formatNumber } from '../../utils/format'
import {
  examDifficultyLabels,
  examSourceLabels,
  examSourceTones,
  examStatusLabels,
  examStatusTones,
  labelFor,
} from '../../utils/labels'
import { useExamDetailQuery } from './content.queries'
import { OwnerLink } from './OwnerLink'
import { QuestionView } from './QuestionView'

/** An exam with every question, answer key and — for a student's exam — their answers. */
export function ExamDetailModal({ examId, onClose }: { examId: number; onClose: () => void }) {
  const { data: exam, isPending, isError, error } = useExamDetailQuery(examId)
  const showAnswers = exam?.owner.type === 'user' && exam.status === 'completed'

  return (
    <Modal onClose={onClose} title={exam?.title ?? 'Sınav'} description="Sınav ve soruları" size="xl">
      <ListStatus
        isPending={isPending}
        isError={isError}
        error={error}
        isEmpty={false}
        loadingLabel="Sınav yükleniyor…"
        emptyTitle=""
      >
        {exam ? (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-1.5">
              <Badge tone={examSourceTones[exam.source]}>{labelFor(examSourceLabels, exam.source)}</Badge>
              <Badge tone={examStatusTones[exam.status]}>{labelFor(examStatusLabels, exam.status)}</Badge>
              {exam.difficulty ? <Badge>{labelFor(examDifficultyLabels, exam.difficulty)}</Badge> : null}
            </div>

            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-xs text-slate-400">Sahibi</dt>
                <dd className="mt-0.5">
                  <OwnerLink owner={exam.owner} onNavigate={onClose} />
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">Ders / Format</dt>
                <dd className="text-slate-800">
                  {exam.subject?.name ?? exam.exam_format?.name ?? '—'}
                  {exam.topic ? <span className="block text-xs text-slate-500">{exam.topic.name}</span> : null}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">Soru / Süre</dt>
                <dd className="text-slate-800">
                  {formatNumber(exam.questions_count)} soru
                  {exam.duration_minutes ? ` · ${exam.duration_minutes} dk` : ''}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">Oluşturulma</dt>
                <dd className="text-slate-800">{formatDateTime(exam.created_at)}</dd>
              </div>
              {exam.organization ? (
                <div>
                  <dt className="text-xs text-slate-400">Kurum</dt>
                  <dd className="text-slate-800">{exam.organization.name}</dd>
                </div>
              ) : null}
              {exam.papers_count > 0 ? (
                <div>
                  <dt className="text-xs text-slate-400">Sınav kağıdı</dt>
                  <dd className="text-slate-800">{formatNumber(exam.papers_count)}</dd>
                </div>
              ) : null}
            </dl>

            {exam.result ? (
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-5">
                <Metric label="Puan" value={`%${Math.round(exam.result.score)}`} />
                <Metric label="Doğru" value={exam.result.correct} />
                <Metric label="Yanlış" value={exam.result.wrong} />
                <Metric label="Boş" value={exam.result.empty} />
                <Metric label="Cevaplanan" value={exam.result.answered} />
              </div>
            ) : null}

            {exam.generation_error ? (
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{exam.generation_error}</p>
            ) : null}

            {exam.questions.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">Bu sınavda henüz soru yok.</p>
            ) : (
              <ol className="space-y-4">
                {exam.questions.map((question) => (
                  <li key={question.id} className="rounded-xl border border-slate-200 p-4">
                    <QuestionView
                      question={question}
                      answeredChoiceId={showAnswers ? question.answered_choice_id : undefined}
                    />
                  </li>
                ))}
              </ol>
            )}
          </div>
        ) : null}
      </ListStatus>
    </Modal>
  )
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-lg font-semibold text-slate-900 tabular-nums">{value}</p>
    </div>
  )
}
