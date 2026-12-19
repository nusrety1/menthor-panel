import type { ReactNode } from 'react'
import { Button } from './Button'
import { Card } from './Card'
import { Select } from './Select'

export const PER_PAGE_OPTIONS = [15, 25, 50, 100]

/** The card holding a list page's search box and filters. */
export function FilterBar({
  children,
  hasFilters,
  onClear,
  perPage,
  onPerPageChange,
}: {
  children: ReactNode
  hasFilters: boolean
  onClear: () => void
  perPage?: number
  onPerPageChange?: (value: string) => void
}) {
  return (
    <Card className="p-4">
      <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {children}

        {perPage !== undefined && onPerPageChange ? (
          <Select
            id="per-page"
            aria-label="Sayfa boyutu"
            value={String(perPage)}
            onChange={(event) => onPerPageChange(event.target.value)}
          >
            {PER_PAGE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {size} / sayfa
              </option>
            ))}
          </Select>
        ) : null}

        {hasFilters ? (
          <Button variant="ghost" onClick={onClear} className="justify-self-start">
            Filtreleri temizle
          </Button>
        ) : null}
      </div>
    </Card>
  )
}

/** A select whose first option means "no filter". */
export function FilterSelect({
  id,
  label,
  allLabel,
  value,
  onChange,
  options,
}: {
  id: string
  label: string
  allLabel: string
  value: string
  onChange: (value: string) => void
  options: { value: string | number; label: string }[]
}) {
  return (
    <Select
      id={id}
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      <option value="">{allLabel}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </Select>
  )
}
