import { cn } from '../../utils/cn'

type ProgressTone = 'brand' | 'success' | 'warning' | 'danger'

const toneStyles: Record<ProgressTone, string> = {
  brand: 'bg-brand-500',
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  danger: 'bg-rose-500',
}

export function ProgressBar({
  value,
  tone = 'brand',
  className,
}: {
  /** Yüzde değeri (0–100). */
  value: number
  tone?: ProgressTone
  className?: string
}) {
  const clamped = Math.min(100, Math.max(0, value))

  return (
    <div className={cn('h-2 w-full overflow-hidden rounded-full bg-slate-100', className)}>
      <div
        className={cn('h-full rounded-full transition-[width] duration-500', toneStyles[tone])}
        style={{ width: `${clamped}%` }}
      />
    </div>
  )
}
