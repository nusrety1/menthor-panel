import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { TableWrapper, Td, Th } from '../../components/ui/Table'
import type { PanelPaper } from '../../types/panel'
import { formatDate, formatText } from '../../utils/format'

export function PaperTable({
  papers,
  onOpen,
  showMaster = false,
}: {
  papers: PanelPaper[]
  onOpen: (paperId: number) => void
  showMaster?: boolean
}) {
  return (
    <TableWrapper>
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50">
          <tr>
            <Th>Öğrenci</Th>
            {showMaster ? <Th>Eğitimci</Th> : null}
            <Th>Sınav</Th>
            <Th>Not</Th>
            <Th className="text-right">Sayfa</Th>
            <Th>Sınav tarihi</Th>
            <Th />
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {papers.map((paper) => (
            <tr key={paper.id} className="transition-colors hover:bg-slate-50">
              <Td>
                <div className="flex items-center gap-3">
                  {paper.thumb_url ? (
                    <img
                      src={paper.thumb_url}
                      alt=""
                      className="h-12 w-9 shrink-0 rounded border border-slate-200 object-cover"
                    />
                  ) : null}
                  <div>
                    <p className="font-medium text-slate-900">{formatText(paper.student_name)}</p>
                    <p className="text-xs text-slate-500">
                      {paper.student_number ? `No: ${paper.student_number}` : 'Numara yok'}
                    </p>
                    {paper.student?.user_id ? (
                      <Link
                        to={`/students/${paper.student.user_id}`}
                        className="text-xs font-medium text-brand-700 hover:text-brand-800"
                      >
                        Uygulama hesabı
                      </Link>
                    ) : null}
                  </div>
                </div>
              </Td>
              {showMaster ? (
                <Td>
                  {paper.master ? (
                    <Link to={`/masters/${paper.master.id}`} className="text-slate-800 hover:text-brand-700">
                      {paper.master.name}
                    </Link>
                  ) : (
                    '—'
                  )}
                </Td>
              ) : null}
              <Td>
                <p className="text-slate-800">{formatText(paper.exam_name)}</p>
                {paper.subject ? <p className="text-xs text-slate-500">{paper.subject}</p> : null}
              </Td>
              <Td>{paper.grade ? <Badge tone="brand">{paper.grade}</Badge> : <span className="text-slate-400">—</span>}</Td>
              <Td className="text-right tabular-nums">{paper.page_count}</Td>
              <Td className="whitespace-nowrap text-slate-500">{formatDate(paper.exam_date ?? paper.created_at)}</Td>
              <Td className="text-right">
                <Button variant="secondary" size="sm" onClick={() => onOpen(paper.id)}>
                  Görüntüle
                </Button>
              </Td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableWrapper>
  )
}
