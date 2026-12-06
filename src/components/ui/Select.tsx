import type { ReactNode, Ref, SelectHTMLAttributes } from 'react'
import { cn } from '../../utils/cn'

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  error?: string
  ref?: Ref<HTMLSelectElement>
  children: ReactNode
}

export function Select({ label, error, className, id, ref, children, ...props }: SelectProps) {
  return (
    <div className="w-full">
      {label ? (
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
          {label}
        </label>
      ) : null}
      <select
        id={id}
        ref={ref}
        aria-invalid={error ? true : undefined}
        className={cn(
          'block w-full rounded-lg border-0 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-inset focus:ring-brand-600 disabled:bg-slate-50',
          error && 'ring-rose-400 focus:ring-rose-500',
          className,
        )}
        {...props}
      >
        {children}
      </select>
      {error ? <p className="mt-1.5 text-sm text-rose-600">{error}</p> : null}
    </div>
  )
}
