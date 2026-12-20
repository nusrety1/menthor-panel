import {
  Children,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  type SelectHTMLAttributes,
} from 'react'
import { createPortal } from 'react-dom'
import { cn } from '../../utils/cn'
import { CheckIcon, ChevronDownIcon, SearchIcon } from './icons'

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  error?: string
  ref?: Ref<HTMLSelectElement>
  children: ReactNode
  /** Arama kutusunun yer tutucu metni. */
  searchPlaceholder?: string
}

interface SelectOption {
  value: string
  label: string
  disabled: boolean
}

/** Bir düğümün düz metnini çıkarır (`{size} / sayfa` gibi karışık çocuklar dahil). */
function textOf(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children)
  return ''
}

/** `<option>` çocuklarını (fragment ve dizilerin içindekiler dahil) düz bir listeye çevirir. */
function collectOptions(children: ReactNode, into: SelectOption[] = []): SelectOption[] {
  Children.forEach(children, (child) => {
    if (!isValidElement<{ children?: ReactNode; value?: unknown; disabled?: boolean }>(child)) return
    if (child.type === 'option') {
      const label = textOf(child.props.children)
      const value = child.props.value === undefined ? label : String(child.props.value)
      into.push({ value, label, disabled: Boolean(child.props.disabled) })
    } else {
      collectOptions(child.props.children, into)
    }
  })
  return into
}

/** Türkçe karakterlere ve aksanlara duyarsız arama için metni sadeleştirir. */
function normalize(text: string): string {
  return text
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
}

const PANEL_MAX_HEIGHT = 288

/**
 * Aranabilir select. Formlarla uyum için gizli bir yerel `<select>` taşır: `register`,
 * `value`/`onChange` ve `<option>` çocukları yerel select'teki gibi kullanılır.
 */
export function Select({
  label,
  error,
  className,
  id,
  ref,
  children,
  disabled,
  searchPlaceholder = 'Ara...',
  'aria-label': ariaLabel,
  onFocus,
  ...props
}: SelectProps) {
  const autoId = useId()
  const triggerId = id ?? `select-${autoId}`
  const listboxId = `${triggerId}-listbox`

  const selectRef = useRef<HTMLSelectElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const options = useMemo(() => collectOptions(children), [children])

  const [currentValue, setCurrentValue] = useState<string>(() =>
    props.value !== undefined ? String(props.value) : props.defaultValue !== undefined ? String(props.defaultValue) : '',
  )
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [position, setPosition] = useState<{ top: number; left: number; width: number; placement: 'bottom' | 'top' } | null>(
    null,
  )

  const setSelectRef = useCallback(
    (node: HTMLSelectElement | null) => {
      selectRef.current = node
      if (typeof ref === 'function') ref(node)
      else if (ref) (ref as { current: HTMLSelectElement | null }).current = node
    },
    [ref],
  )

  // Yerel select'in değeri dışarıdan (react-hook-form reset/defaultValues, kontrollü value) değişebilir.
  useLayoutEffect(() => {
    const native = selectRef.current
    if (native && native.value !== currentValue) setCurrentValue(native.value)
  })

  const selected = options.find((option) => option.value === currentValue) ?? options[0]

  const filtered = useMemo(() => {
    const needle = normalize(query.trim())
    if (!needle) return options
    return options.filter((option) => normalize(option.label).includes(needle))
  }, [options, query])

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current
    if (!trigger) return
    const rect = trigger.getBoundingClientRect()
    const spaceBelow = window.innerHeight - rect.bottom
    const placement = spaceBelow < PANEL_MAX_HEIGHT + 16 && rect.top > spaceBelow ? 'top' : 'bottom'
    setPosition({
      top: placement === 'bottom' ? rect.bottom + 4 : rect.top - 4,
      left: rect.left,
      width: rect.width,
      placement,
    })
  }, [])

  const openPanel = (initialQuery = '') => {
    if (disabled) return
    const native = selectRef.current
    const value = native ? native.value : currentValue
    setCurrentValue(value)
    setQuery(initialQuery)
    const selectedIndex = options.findIndex((option) => option.value === value)
    setActiveIndex(initialQuery ? 0 : Math.max(selectedIndex, 0))
    updatePosition()
    setOpen(true)
  }

  const closePanel = (focusTrigger = true) => {
    setOpen(false)
    setQuery('')
    if (focusTrigger) triggerRef.current?.focus()
  }

  const choose = (option: SelectOption) => {
    if (option.disabled) return
    const native = selectRef.current
    if (native && native.value !== option.value) {
      native.value = option.value
      native.dispatchEvent(new Event('change', { bubbles: true }))
    }
    setCurrentValue(option.value)
    closePanel()
  }

  useEffect(() => {
    if (!open) return
    searchRef.current?.focus()

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) return
      setOpen(false)
      setQuery('')
    }
    const handleReposition = (event: Event) => {
      if (panelRef.current?.contains(event.target as Node)) return
      updatePosition()
    }

    document.addEventListener('mousedown', handlePointerDown)
    window.addEventListener('resize', handleReposition)
    window.addEventListener('scroll', handleReposition, true)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      window.removeEventListener('resize', handleReposition)
      window.removeEventListener('scroll', handleReposition, true)
    }
  }, [open, updatePosition])

  // Klavyeyle gezinirken etkin seçeneği görünür tut.
  useEffect(() => {
    if (!open) return
    const item = listRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)
    item?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex, open])

  const moveActive = (delta: number) => {
    if (filtered.length === 0) return
    let next = activeIndex
    for (let step = 0; step < filtered.length; step += 1) {
      next = (next + delta + filtered.length) % filtered.length
      if (!filtered[next].disabled) break
    }
    setActiveIndex(next)
  }

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
      event.preventDefault()
      openPanel()
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault()
      openPanel(event.key)
    }
  }

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        moveActive(1)
        break
      case 'ArrowUp':
        event.preventDefault()
        moveActive(-1)
        break
      case 'Home':
        event.preventDefault()
        setActiveIndex(0)
        break
      case 'End':
        event.preventDefault()
        setActiveIndex(Math.max(filtered.length - 1, 0))
        break
      case 'Enter': {
        event.preventDefault()
        const option = filtered[activeIndex]
        if (option) choose(option)
        break
      }
      case 'Escape':
        // Modal'ın ESC dinleyicisine ulaşıp pencereyi kapatmasın.
        event.preventDefault()
        event.stopPropagation()
        closePanel()
        break
      case 'Tab':
        closePanel(false)
        break
    }
  }

  const activeOption = filtered[activeIndex]

  return (
    <div className="w-full">
      {label ? (
        <label htmlFor={triggerId} className="mb-1.5 block text-sm font-medium text-slate-700">
          {label}
        </label>
      ) : null}

      <select
        ref={setSelectRef}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
        onFocus={(event) => {
          // react-hook-form hata durumunda alanı odaklar: odağı görünen düğmeye aktar.
          triggerRef.current?.focus()
          onFocus?.(event)
        }}
        {...props}
      >
        {children}
      </select>

      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-invalid={error ? true : undefined}
        onClick={() => (open ? closePanel() : openPanel())}
        onKeyDown={handleTriggerKeyDown}
        className={cn(
          'flex w-full items-center justify-between gap-2 rounded-lg border-0 bg-white px-3 py-2 text-left text-sm text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-brand-600 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500',
          open && 'ring-2 ring-brand-600',
          error && 'ring-rose-400 focus:ring-rose-500',
          className,
        )}
      >
        <span className="truncate">{selected?.label ?? '\u00a0'}</span>
        <ChevronDownIcon className={cn('shrink-0 text-slate-400 transition-transform', open && 'rotate-180')} />
      </button>

      {error ? <p className="mt-1.5 text-sm text-rose-600">{error}</p> : null}

      {open && position
        ? createPortal(
            <div
              ref={panelRef}
              className="fixed z-[60] flex flex-col overflow-hidden rounded-lg bg-white shadow-lg ring-1 ring-slate-200"
              style={{
                left: position.left,
                width: Math.max(position.width, 192),
                maxHeight: PANEL_MAX_HEIGHT,
                ...(position.placement === 'bottom'
                  ? { top: position.top }
                  : { bottom: window.innerHeight - position.top }),
              }}
            >
              <div className="relative border-b border-slate-100 p-2">
                <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-slate-400">
                  <SearchIcon />
                </span>
                <input
                  ref={searchRef}
                  type="text"
                  role="combobox"
                  aria-expanded="true"
                  aria-controls={listboxId}
                  aria-autocomplete="list"
                  aria-activedescendant={activeOption ? `${listboxId}-${activeIndex}` : undefined}
                  aria-label={searchPlaceholder}
                  placeholder={searchPlaceholder}
                  autoComplete="off"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value)
                    setActiveIndex(0)
                  }}
                  onKeyDown={handleSearchKeyDown}
                  className="block w-full rounded-md border-0 bg-slate-50 py-1.5 pl-8 pr-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-brand-600"
                />
              </div>

              <ul ref={listRef} id={listboxId} role="listbox" aria-label={label ?? ariaLabel} className="overflow-y-auto py-1">
                {filtered.length === 0 ? (
                  <li className="px-3 py-2 text-sm text-slate-500">Sonuç bulunamadı</li>
                ) : (
                  filtered.map((option, index) => {
                    const isSelected = option.value === currentValue
                    const isActive = index === activeIndex
                    return (
                      <li
                        key={`${option.value}-${index}`}
                        id={`${listboxId}-${index}`}
                        data-index={index}
                        role="option"
                        aria-selected={isSelected}
                        aria-disabled={option.disabled || undefined}
                        onMouseEnter={() => setActiveIndex(index)}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => choose(option)}
                        className={cn(
                          'flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm text-slate-700',
                          isActive && 'bg-brand-50 text-brand-700',
                          isSelected && 'font-medium text-slate-900',
                          option.disabled && 'cursor-not-allowed opacity-50',
                        )}
                      >
                        <span className="truncate">{option.label}</span>
                        {isSelected ? <CheckIcon className="shrink-0 text-brand-600" /> : null}
                      </li>
                    )
                  })
                )}
              </ul>
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}
