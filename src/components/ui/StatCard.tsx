import type { ReactNode } from 'react'
import { cn } from '../../utils/cn'
import { Card } from './Card'
import type { BadgeTone } from './Badge'

const iconToneStyles: Record<BadgeTone, string> = {
  neutral: 'bg-slate-100 text-slate-600',
  success: 'bg-emerald-50 text-emerald-600',
  warning: 'bg-amber-50 text-amber-600',
  danger: 'bg-rose-50 text-rose-600',
  brand: 'bg-brand-50 text-brand-600',
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'brand',
}: {
  label: string
  value: ReactNode
  hint?: string
  icon?: ReactNode
  tone?: BadgeTone
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {value}
          </p>
          {hint ? <p className="mt-1 text-xs text-slate-400">{hint}</p> : null}
        </div>
        {icon ? (
          <span
            className={cn(
              'flex size-10 shrink-0 items-center justify-center rounded-lg',
              iconToneStyles[tone],
            )}
          >
            {icon}
          </span>
        ) : null}
      </div>
    </Card>
  )
}
