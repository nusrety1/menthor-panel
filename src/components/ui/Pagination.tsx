import type { PaginationMeta } from '../../types/api'
import { formatNumber } from '../../utils/format'
import { Button } from './Button'
import { ChevronLeftIcon, ChevronRightIcon } from './icons'

export function Pagination({
  meta,
  onPageChange,
}: {
  meta: PaginationMeta
  onPageChange: (page: number) => void
}) {
  const totalPages = Math.max(meta.total_pages, 1)
  const from = meta.total === 0 ? 0 : (meta.current_page - 1) * meta.per_page + 1
  const to = meta.total === 0 ? 0 : from + meta.count - 1

  return (
    <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-slate-600">
        <span className="font-medium text-slate-900">
          {formatNumber(from)}–{formatNumber(to)}
        </span>{' '}
        / {formatNumber(meta.total)} kayıt
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={meta.current_page <= 1}
          onClick={() => onPageChange(meta.current_page - 1)}
          leftIcon={<ChevronLeftIcon />}
        >
          Önceki
        </Button>
        <span className="px-1 text-sm text-slate-600 tabular-nums">
          {meta.current_page} / {totalPages}
        </span>
        <Button
          variant="secondary"
          size="sm"
          disabled={meta.current_page >= totalPages}
          onClick={() => onPageChange(meta.current_page + 1)}
        >
          Sonraki
          <ChevronRightIcon />
        </Button>
      </div>
    </div>
  )
}
