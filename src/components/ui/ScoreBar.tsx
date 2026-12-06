import type { MasteryLevel } from '../../types/panel'
import { cn } from '../../utils/cn'
import { masteryLevelTones } from '../../utils/labels'
import type { BadgeTone } from './Badge'

const barToneStyles: Record<BadgeTone, string> = {
  neutral: 'bg-slate-400',
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  danger: 'bg-rose-500',
  brand: 'bg-brand-500',
}

export function ScoreBar({
  score,
  level,
  className,
}: {
  score: number
  level: MasteryLevel
  className?: string
}) {
  const clamped = Math.min(100, Math.max(0, score))

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-200">
        <div
          className={cn('h-full rounded-full', barToneStyles[masteryLevelTones[level]])}
          style={{ width: `${clamped}%` }}
        />
      </div>
      <span className="w-8 text-right text-sm font-medium text-slate-700 tabular-nums">
        {clamped}
      </span>
    </div>
  )
}
