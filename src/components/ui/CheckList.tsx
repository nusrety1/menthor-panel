import { useMemo, useState, type ReactNode } from 'react'
import { cn } from '../../utils/cn'
import { SearchInput } from './SearchInput'
import { Spinner } from './Spinner'
import { CheckIcon } from './icons'

export interface CheckListItem {
  id: number
  title: string
  subtitle?: ReactNode
  /** Extra text the search box matches (e.g. a school number). */
  keywords?: string
}

/** Türkçe karakterlere ve aksanlara duyarsız arama için metni sadeleştirir. */
function normalize(text: string): string {
  return text
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
}

/**
 * A searchable multi-select list with checkboxes, a selection counter and
 * "select all / none" for the visible rows.
 */
export function CheckList({
  id,
  label,
  items,
  selected,
  onChange,
  searchPlaceholder = 'Ara',
  emptyText = 'Kayıt bulunamadı.',
  isLoading = false,
  disabled = false,
  disabledText,
  error,
  maxHeightClass = 'max-h-64',
}: {
  id: string
  label: string
  items: CheckListItem[]
  selected: number[]
  onChange: (ids: number[]) => void
  searchPlaceholder?: string
  emptyText?: string
  isLoading?: boolean
  disabled?: boolean
  /** Shown instead of the list while `disabled`. */
  disabledText?: string
  error?: string
  maxHeightClass?: string
}) {
  const [query, setQuery] = useState('')
  const selectedSet = useMemo(() => new Set(selected), [selected])

  const visible = useMemo(() => {
    const needle = normalize(query.trim())
    if (!needle) return items

    return items.filter((item) => normalize(`${item.title} ${item.keywords ?? ''}`).includes(needle))
  }, [items, query])

  const allVisibleSelected = visible.length > 0 && visible.every((item) => selectedSet.has(item.id))

  const toggle = (itemId: number) =>
    onChange(selectedSet.has(itemId) ? selected.filter((value) => value !== itemId) : [...selected, itemId])

  const toggleVisible = () => {
    const visibleIds = new Set(visible.map((item) => item.id))

    onChange(
      allVisibleSelected
        ? selected.filter((value) => !visibleIds.has(value))
        : [...selected, ...visible.filter((item) => !selectedSet.has(item.id)).map((item) => item.id)],
    )
  }

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-slate-700">{label}</p>
        <span className="text-xs text-slate-500">{selected.length} seçili</span>
      </div>

      {disabled ? (
        <p className="rounded-lg bg-slate-50 px-3 py-4 text-center text-sm text-slate-500 ring-1 ring-slate-200">
          {disabledText}
        </p>
      ) : (
        <div className={cn('rounded-lg ring-1 ring-slate-200', error && 'ring-rose-400')}>
          <div className="flex items-center gap-2 border-b border-slate-100 p-2">
            <SearchInput
              id={`${id}-search`}
              placeholder={searchPlaceholder}
              value={query}
              onChange={setQuery}
              className="flex-1"
            />
            <button
              type="button"
              onClick={toggleVisible}
              disabled={visible.length === 0}
              className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-brand-700 hover:bg-brand-50 disabled:text-slate-300"
            >
              {allVisibleSelected ? 'Hiçbirini seçme' : query ? 'Sonuçları seç' : 'Tümünü seç'}
            </button>
          </div>

          <ul id={id} role="listbox" aria-multiselectable="true" aria-label={label} className={cn('overflow-y-auto', maxHeightClass)}>
            {isLoading && items.length === 0 ? (
              <li className="flex items-center gap-2 px-3 py-3 text-sm text-slate-500">
                <Spinner className="size-4" /> Yükleniyor…
              </li>
            ) : null}
            {!isLoading && visible.length === 0 ? <li className="px-3 py-3 text-sm text-slate-500">{emptyText}</li> : null}
            {visible.map((item) => {
              const isSelected = selectedSet.has(item.id)

              return (
                <li key={item.id} role="option" aria-selected={isSelected} className="border-b border-slate-100 last:border-0">
                  <button
                    type="button"
                    onClick={() => toggle(item.id)}
                    className={cn(
                      'flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-slate-50',
                      isSelected && 'bg-brand-50/60',
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'flex size-4 shrink-0 items-center justify-center rounded ring-1 ring-inset',
                        isSelected ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white ring-slate-300',
                      )}
                    >
                      {isSelected ? <CheckIcon className="size-3" /> : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-slate-900">{item.title}</span>
                      {item.subtitle ? <span className="block truncate text-xs text-slate-500">{item.subtitle}</span> : null}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {error ? <p className="mt-1.5 text-sm text-rose-600">{error}</p> : null}
    </div>
  )
}
