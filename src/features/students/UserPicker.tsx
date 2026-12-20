import { useState } from 'react'
import { SearchInput } from '../../components/ui/SearchInput'
import { Spinner } from '../../components/ui/Spinner'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import type { PanelStudent } from '../../types/panel'
import { cn } from '../../utils/cn'
import { useStudentsQuery } from './students.queries'

/** Search and pick an app (student) account. */
export function UserPicker({
  selected,
  onSelect,
}: {
  selected: Pick<PanelStudent, 'id' | 'name' | 'email'> | null
  onSelect: (user: PanelStudent | null) => void
}) {
  const [search, setSearch] = useState('')
  const debounced = useDebouncedValue(search, 300)
  const { data, isFetching } = useStudentsQuery({ page: 1, per_page: 8, search: debounced || undefined })
  const users = data?.data ?? []

  if (selected) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg bg-brand-50 px-3 py-2 ring-1 ring-brand-200">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-slate-900">{selected.name}</p>
          <p className="truncate text-xs text-slate-500">{selected.email}</p>
        </div>
        <button
          type="button"
          onClick={() => onSelect(null)}
          className="text-xs font-medium text-brand-700 hover:text-brand-800"
        >
          Değiştir
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <SearchInput id="user-picker" placeholder="İsim veya e-posta ile hesap ara" value={search} onChange={setSearch} />
      <div className="max-h-56 overflow-y-auto rounded-lg ring-1 ring-slate-200">
        {isFetching && users.length === 0 ? (
          <div className="flex items-center gap-2 px-3 py-3 text-sm text-slate-500">
            <Spinner className="size-4" /> Aranıyor…
          </div>
        ) : null}
        {!isFetching && users.length === 0 ? (
          <p className="px-3 py-3 text-sm text-slate-500">Hesap bulunamadı.</p>
        ) : null}
        {users.map((user) => (
          <button
            key={user.id}
            type="button"
            onClick={() => onSelect(user)}
            className={cn('block w-full px-3 py-2 text-left hover:bg-slate-50', 'border-b border-slate-100 last:border-0')}
          >
            <span className="block text-sm font-medium text-slate-900">{user.name}</span>
            <span className="block text-xs text-slate-500">
              {user.email}
              {user.organization ? ` · ${user.organization.name}` : ''}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
