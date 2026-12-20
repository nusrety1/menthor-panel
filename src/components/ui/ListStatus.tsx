import type { ReactNode } from 'react'
import { normalizeApiError } from '../../lib/api'
import { Alert } from './Alert'
import { EmptyState } from './EmptyState'
import { Spinner } from './Spinner'

/**
 * The loading / error / empty states of a list. Renders `children` once there
 * is data to show.
 */
export function ListStatus({
  isPending,
  isError,
  error,
  isEmpty,
  loadingLabel = 'Yükleniyor…',
  emptyTitle,
  emptyDescription,
  emptyAction,
  children,
}: {
  isPending: boolean
  isError: boolean
  error: unknown
  isEmpty: boolean
  loadingLabel?: string
  emptyTitle: string
  emptyDescription?: string
  emptyAction?: ReactNode
  children: ReactNode
}) {
  if (isError) {
    return (
      <div className="p-4">
        <Alert>{normalizeApiError(error).message}</Alert>
      </div>
    )
  }

  if (isPending) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
        <Spinner className="size-5 text-brand-600" />
        {loadingLabel}
      </div>
    )
  }

  if (isEmpty) {
    return <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />
  }

  return <>{children}</>
}
