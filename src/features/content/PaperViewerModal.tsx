import { useId } from 'react'
import { Badge } from '../../components/ui/Badge'
import { ListStatus } from '../../components/ui/ListStatus'
import { Modal } from '../../components/ui/Modal'
import type { PanelPaperPage, PaperStroke } from '../../types/panel'
import { formatDate, formatText } from '../../utils/format'
import { usePaperDetailQuery } from './content.queries'

function strokePath(stroke: PaperStroke): string {
  return stroke.points
    .map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x} ${point.y}`)
    .join(' ')
}

/**
 * A scanned page with the educator's pen marks drawn on top. Strokes are stored
 * in normalised (0..1) coordinates, so they are drawn in a 1×1 viewBox
 * stretched over the image. Eraser strokes mask out the ink beneath them.
 */
function PaperPage({ page }: { page: PanelPaperPage }) {
  const maskId = useId()
  const ink = page.strokes.filter((stroke) => !stroke.erase && stroke.points.length > 0)
  const erasers = page.strokes.filter((stroke) => stroke.erase && stroke.points.length > 0)

  return (
    <div className="relative overflow-hidden rounded-lg border border-slate-200 bg-white">
      <img src={page.url} alt={`Sayfa ${page.position + 1}`} className="block h-auto w-full" />
      <svg
        className="pointer-events-none absolute inset-0 size-full"
        viewBox="0 0 1 1"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {erasers.length > 0 ? (
          <defs>
            <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="1" height="1">
              <rect x="0" y="0" width="1" height="1" fill="white" />
              {erasers.map((stroke, index) => (
                <path
                  key={index}
                  d={strokePath(stroke)}
                  fill="none"
                  stroke="black"
                  strokeWidth={stroke.width ?? 16}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </mask>
          </defs>
        ) : null}
        <g mask={erasers.length > 0 ? `url(#${maskId})` : undefined}>
          {ink.map((stroke, index) => (
            <path
              key={index}
              d={strokePath(stroke)}
              fill="none"
              stroke={stroke.color ?? '#e11d48'}
              strokeWidth={stroke.width ?? 3}
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </g>
      </svg>
    </div>
  )
}

export function PaperViewerModal({ paperId, onClose }: { paperId: number; onClose: () => void }) {
  const { data: paper, isPending, isError, error } = usePaperDetailQuery(paperId)

  return (
    <Modal
      onClose={onClose}
      title={paper ? formatText(paper.student_name) : 'Sınav kağıdı'}
      description={paper ? formatText(paper.exam_name) : undefined}
      size="xl"
    >
      <ListStatus
        isPending={isPending}
        isError={isError}
        error={error}
        isEmpty={false}
        loadingLabel="Kağıt yükleniyor…"
        emptyTitle=""
      >
        {paper ? (
          <div className="space-y-5">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-5">
              <Info label="Eğitimci" value={paper.master?.name} />
              <Info label="Okul no" value={paper.student_number} />
              <Info label="Ders" value={paper.subject} />
              <Info label="Sınav tarihi" value={formatDate(paper.exam_date)} />
              <div>
                <dt className="text-xs text-slate-400">Not</dt>
                <dd>{paper.grade ? <Badge tone="brand">{paper.grade}</Badge> : '—'}</dd>
              </div>
            </dl>

            {(paper.pages ?? []).length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">Bu kağıtta sayfa yok.</p>
            ) : (
              <div className="space-y-4">
                {(paper.pages ?? []).map((page) => (
                  <div key={page.id}>
                    <p className="mb-1.5 text-xs font-medium text-slate-500">Sayfa {page.position + 1}</p>
                    <PaperPage page={page} />
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : null}
      </ListStatus>
    </Modal>
  )
}

function Info({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div>
      <dt className="text-xs text-slate-400">{label}</dt>
      <dd className="text-slate-800">{formatText(value)}</dd>
    </div>
  )
}
