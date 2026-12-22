import { useState } from 'react'
import { Badge, type BadgeTone } from '../../components/ui/Badge'
import { QuestionText } from '../../components/ui/QuestionText'
import { ListStatus } from '../../components/ui/ListStatus'
import { Modal } from '../../components/ui/Modal'
import type { AssignmentFile, AssignmentQuestion, AssignmentRecipient, AssignmentStatus } from '../../types/panel'
import { cn } from '../../utils/cn'
import { formatDateTime } from '../../utils/format'
import { useAssignmentDetailQuery } from './assignments.queries'

export const assignmentStatusTones: Record<AssignmentStatus, BadgeTone> = {
  pending: 'brand',
  overdue: 'danger',
  submitted: 'success',
  late: 'warning',
}

/** A homework with its content, questions (with answer keys) and every student's hand-in. */
export function AssignmentDetailModal({ assignmentId, onClose }: { assignmentId: number; onClose: () => void }) {
  const { data: assignment, isPending, isError, error } = useAssignmentDetailQuery(assignmentId)
  const [openStudentId, setOpenStudentId] = useState<number | null>(null)

  return (
    <Modal onClose={onClose} title={assignment?.title ?? 'Ödev'} description="Ödev ve teslimler" size="xl">
      <ListStatus isPending={isPending} isError={isError} error={error} isEmpty={false} loadingLabel="Ödev yükleniyor…" emptyTitle="">
        {assignment ? (
          <div className="space-y-6">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4">
              <Fact label="Eğitimci" value={assignment.master?.name ?? '—'} />
              <Fact label="Kurum" value={assignment.organization?.name ?? 'Bağımsız'} />
              <Fact label="Ders" value={assignment.subject?.name ?? 'Ders yok'} />
              <Fact label="Teslim tarihi" value={formatDateTime(assignment.due_at)} />
              <Fact label="Teslim" value={`${assignment.submissions_count ?? 0} / ${assignment.students_count ?? 0}`} />
              <Fact label="Oluşturulma" value={formatDateTime(assignment.created_at)} />
            </dl>

            {assignment.description ? (
              <section>
                <SectionTitle>Açıklama</SectionTitle>
                <p className="whitespace-pre-wrap text-sm text-slate-700">{assignment.description}</p>
              </section>
            ) : null}

            {assignment.attachments?.length ? (
              <section>
                <SectionTitle>İçerik belgeleri</SectionTitle>
                <Files files={assignment.attachments} />
              </section>
            ) : null}

            {assignment.questions?.length ? (
              <section>
                <SectionTitle>Sorular</SectionTitle>
                <ol className="space-y-3">
                  {assignment.questions.map((question, index) => (
                    <li key={question.id} className="rounded-xl border border-slate-200 p-3">
                      <Question index={index} question={question} />
                    </li>
                  ))}
                </ol>
              </section>
            ) : null}

            <section>
              <SectionTitle>Öğrenciler</SectionTitle>
              <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {(assignment.students ?? []).map((student) => (
                  <Recipient
                    key={student.id}
                    open={openStudentId === student.id}
                    onToggle={() => setOpenStudentId(openStudentId === student.id ? null : student.id)}
                    questions={assignment.questions ?? []}
                    student={student}
                  />
                ))}
              </ul>
            </section>
          </div>
        ) : null}
      </ListStatus>
    </Modal>
  )
}

function Recipient({
  student,
  questions,
  open,
  onToggle,
}: {
  student: AssignmentRecipient
  questions: AssignmentQuestion[]
  open: boolean
  onToggle: () => void
}) {
  const submission = student.submission

  return (
    <li className="p-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-slate-900">{student.name}</p>
          <p className="text-xs text-slate-500">
            {student.student_number}
            {student.has_account ? '' : ' · uygulama hesabı yok'}
            {submission ? ` · ${formatDateTime(submission.submitted_at)}` : ''}
          </p>
        </div>
        <Badge tone={assignmentStatusTones[student.status]}>{student.status_label}</Badge>
        {submission ? (
          <button type="button" onClick={onToggle} className="text-xs font-medium text-brand-700 hover:underline">
            {open ? 'Teslimi gizle' : 'Teslimi gör'}
          </button>
        ) : null}
      </div>

      {submission && open ? (
        <div className="mt-3 space-y-3 rounded-lg bg-slate-50 p-3">
          <div>
            <p className="text-xs font-semibold text-slate-500">Öğrencinin yazdıkları</p>
            <p className="mt-1 whitespace-pre-wrap text-sm text-slate-800">{submission.content || '—'}</p>
          </div>
          {questions.length ? (
            <ol className="space-y-2">
              {questions.map((question, index) => {
                const answer = submission.answers.find((item) => item.question_id === question.id)

                return (
                  <li key={question.id} className="text-sm">
                    <span className="font-medium text-slate-700">{index + 1}. </span>
                    <span className="text-slate-800">{answer?.answer ?? <span className="text-slate-400">Boş</span>}</span>
                    {answer?.is_correct === true ? <Badge className="ml-2" tone="success">Doğru</Badge> : null}
                    {answer?.is_correct === false ? <Badge className="ml-2" tone="danger">Yanlış</Badge> : null}
                  </li>
                )
              })}
            </ol>
          ) : null}
          {submission.files.length ? <Files files={submission.files} /> : <p className="text-xs text-slate-500">Dosya yüklenmedi.</p>}
        </div>
      ) : null}
    </li>
  )
}

function Question({ question, index }: { question: AssignmentQuestion; index: number }) {
  return (
    <div className="space-y-2 text-sm">
      <p className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-slate-900">{index + 1}.</span>
        <Badge>{question.type_label}</Badge>
      </p>
      <QuestionText className="text-slate-800" content={question.content} />
      {question.options.length ? (
        <ul className="space-y-1">
          {question.options.map((option) => (
            <li
              key={option.key}
              className={cn(
                'flex gap-2 rounded-md px-2 py-1',
                option.key === question.answer_key ? 'bg-emerald-50 text-emerald-800' : 'text-slate-700',
              )}
            >
              <span className="font-semibold">{option.key})</span>
              <QuestionText className="flex-1" content={option.text} />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

function Files({ files }: { files: AssignmentFile[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {files.map((file) => (
        <li key={file.id}>
          <a
            href={file.url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-1.5 pr-3 text-xs font-medium text-slate-700 hover:border-brand-300 hover:text-brand-700"
          >
            {file.kind === 'image' ? (
              <img src={file.url} alt="" className="size-10 rounded object-cover" loading="lazy" />
            ) : (
              <span className="grid size-10 place-items-center rounded bg-slate-100 text-[10px] font-semibold uppercase text-slate-500">
                {file.name.split('.').pop()?.slice(0, 4)}
              </span>
            )}
            <span className="max-w-48 truncate">{file.name}</span>
          </a>
        </li>
      ))}
    </ul>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-slate-400">{label}</dt>
      <dd className="text-slate-800">{value}</dd>
    </div>
  )
}

function SectionTitle({ children }: { children: string }) {
  return <h3 className="mb-2 text-sm font-semibold text-slate-900">{children}</h3>
}
