import type { ReactNode } from 'react'
import { cn } from '../../utils/cn'

type AlertTone = 'danger' | 'info'

const toneStyles: Record<AlertTone, string> = {
  danger: 'bg-rose-50 text-rose-700 ring-rose-200',
  info: 'bg-brand-50 text-brand-700 ring-brand-200',
}

export function Alert({
  tone = 'danger',
  className,
  children,
}: {
  tone?: AlertTone
  className?: string
  children: ReactNode
}) {
  return (
    <div
      role="alert"
      className={cn('rounded-lg px-4 py-3 text-sm ring-1 ring-inset', toneStyles[tone], className)}
    >
      {children}
    </div>
  )
}
