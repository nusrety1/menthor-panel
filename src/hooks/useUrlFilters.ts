import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useDebouncedValue } from './useDebouncedValue'

function readPositiveInt(value: string | null, fallback: number): number {
  const parsed = Number(value)

  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}

/**
 * List filters kept in the URL (so they survive reloads and can be shared):
 * page, page size, a debounced search box and any number of select filters.
 */
export function useUrlFilters<K extends string>(keys: readonly K[], defaultPerPage = 15) {
  const [searchParams, setSearchParams] = useSearchParams()

  const page = readPositiveInt(searchParams.get('page'), 1)
  const perPage = readPositiveInt(searchParams.get('per_page'), defaultPerPage)
  const search = searchParams.get('search') ?? ''

  const [searchInput, setSearchInput] = useState(search)
  const debouncedSearch = useDebouncedValue(searchInput, 400)

  const setParam = useCallback(
    (key: string, value: string, resetPage = true) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)

          if (value) {
            next.set(key, value)
          } else {
            next.delete(key)
          }

          if (resetPage) {
            next.delete('page')
          }

          return next
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  /** Set several params in one navigation, e.g. a new organization and its cleared dependants. */
  const setParams = useCallback(
    (updates: Record<string, string>) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)

          for (const [key, value] of Object.entries(updates)) {
            if (value) {
              next.set(key, value)
            } else {
              next.delete(key)
            }
          }

          next.delete('page')

          return next
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  useEffect(() => {
    if (debouncedSearch !== search) {
      setParam('search', debouncedSearch)
    }
  }, [debouncedSearch, search, setParam])

  const keysSignature = keys.join('|')
  const values = useMemo(() => {
    const result = {} as Record<K, string>

    for (const key of keysSignature.split('|') as K[]) {
      result[key] = searchParams.get(key) ?? ''
    }

    return result
  }, [searchParams, keysSignature])

  const hasFilters = Boolean(search) || Object.values<string>(values).some(Boolean)

  const clear = useCallback(() => {
    setSearchInput('')
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete('search')
        next.delete('page')

        for (const key of keysSignature.split('|')) {
          next.delete(key)
        }

        return next
      },
      { replace: true },
    )
  }, [setSearchParams, keysSignature])

  return {
    page,
    perPage,
    search,
    searchInput,
    setSearchInput,
    values,
    setParam,
    setParams,
    setPage: (next: number) => setParam('page', String(next), false),
    hasFilters,
    clear,
  }
}
