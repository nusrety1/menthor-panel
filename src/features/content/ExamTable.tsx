import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { TableWrapper, Td, Th } from '../../components/ui/Table'
import type { PanelExam } from '../../types/panel'
import { formatDate, formatNumber } from '../../utils/format'
import {
  examSourceLabels,
  examSourceTones,
  examStatusLabels,
  examStatusTones,
  labelFor,
} from '../../utils/labels'
import { OwnerLink } from './OwnerLink'

export function ExamTable({
  exams,
  onOpen,
  showOwner = true,
}: {
  exams: PanelExam[]
  onOpen: (examId: number) => void
  showOwner?: boolean
}) {
  return (
    <TableWrapper>
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50">
          <tr>
            <Th>Sınav</Th>
            {showOwner ? <Th>Sahibi</Th> : null}
            <Th>Kaynak</Th>
            <Th>Durum</Th>
            <Th className="text-right">Soru</Th>
            <Th className="text-right">Sonuç</Th>
            <Th>Tarih</Th>
            <Th />
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {exams.map((exam) => (
            <tr key={exam.id} className="transition-colors hover:bg-slate-50">
              <Td className="min-w-56">
                <button
                  type="button"
                  onClick={() => onOpen(exam.id)}
                  className="text-left font-medium text-slate-900 hover:text-brand-700"
                >
                  {exam.title}
                </button>
                <p className="text-xs text-slate-500">
                  {exam.subject?.name ?? exam.exam_format?.name ?? '—'}
                  {exam.organization ? ` · ${exam.organization.name}` : ''}
                </p>
              </Td>
              {showOwner ? (
                <Td>
                  <OwnerLink owner={exam.owner} />
                </Td>
              ) : null}
              <Td>
                <Badge tone={examSourceTones[exam.source]}>{labelFor(examSourceLabels, exam.source)}</Badge>
              </Td>
              <Td>
                <Badge tone={examStatusTones[exam.status]}>{labelFor(examStatusLabels, exam.status)}</Badge>
              </Td>
              <Td className="text-right tabular-nums">{formatNumber(exam.questions_count)}</Td>
              <Td className="text-right tabular-nums">
                {exam.result ? (
                  <span className="font-medium text-slate-900">%{Math.round(exam.result.score)}</span>
                ) : exam.papers_count > 0 ? (
                  <span className="text-xs text-slate-500">{formatNumber(exam.papers_count)} kağıt</span>
                ) : (
                  '—'
                )}
              </Td>
              <Td className="whitespace-nowrap text-slate-500">{formatDate(exam.created_at)}</Td>
              <Td className="text-right">
                <Button variant="secondary" size="sm" onClick={() => onOpen(exam.id)}>
                  Sorular
                </Button>
              </Td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableWrapper>
  )
}
