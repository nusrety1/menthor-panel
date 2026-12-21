import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { SearchInput } from '../../components/ui/SearchInput'
import { Spinner } from '../../components/ui/Spinner'
import { CloseIcon, PlusIcon } from '../../components/ui/icons'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import type { PanelStudent } from '../../types/panel'
import { useStudentsQuery } from '../students/students.queries'

export interface PendingAccount {
  user: Pick<PanelStudent, 'id' | 'name' | 'email'>
  /** Required only when the account has no student record in the organization yet. */
  student_number: string
  /** A school number the account already carries in this organization. */
  knownNumber: string | null
}

/** The school number an account already has in the organization, if any. */
function knownNumberOf(user: PanelStudent, organizationId: number | null): string | null {
  const classroom = user.classrooms?.[0]
  if (classroom) return classroom.student_number
  if (organizationId !== null && user.organization?.id === organizationId) {
    return user.masters?.[0]?.student_number ?? null
  }
  return null
}

/**
 * Picks existing app accounts of the classroom's organization (or, for an
 * independent classroom, accounts without an organization) to add to it. They
 * are sent with the classroom form; the server reuses each account's student
 * record or creates one with the given school number.
 */
export function AccountAdder({
  organizationId,
  pending,
  onChange,
  memberUserIds,
}: {
  organizationId: number | null
  pending: PendingAccount[]
  onChange: (pending: PendingAccount[]) => void
  /** Accounts already in the classroom: not offered again. */
  memberUserIds: Set<number>
}) {
  const [isOpen, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const debounced = useDebouncedValue(search, 300)
  const { data, isFetching } = useStudentsQuery({
    page: 1,
    per_page: 8,
    search: debounced || undefined,
    organization_id: organizationId ?? 'none',
  })

  const pendingIds = new Set(pending.map((item) => item.user.id))
  const users = (data?.data ?? []).filter((user) => !pendingIds.has(user.id) && !memberUserIds.has(user.id))

  const add = (user: PanelStudent) => {
    const knownNumber = knownNumberOf(user, organizationId)
    onChange([...pending, { user, student_number: knownNumber ?? '', knownNumber }])
    setSearch('')
  }

  const setNumber = (userId: number, value: string) =>
    onChange(pending.map((item) => (item.user.id === userId ? { ...item, student_number: value } : item)))

  const remove = (userId: number) => onChange(pending.filter((item) => item.user.id !== userId))

  return (
    <div className="rounded-lg border border-dashed border-slate-300 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-slate-700">Mevcut öğrenci hesabı ekle</p>
          <p className="text-xs text-slate-500">
            Uygulamada hesabı olan öğrenciyi sınıfa alın. Hesabın kurumda öğrenci kaydı varsa o kullanılır.
          </p>
        </div>
        {!isOpen ? (
          <Button size="sm" variant="secondary" leftIcon={<PlusIcon />} onClick={() => setOpen(true)}>
            Hesap ekle
          </Button>
        ) : null}
      </div>

      {pending.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {pending.map((item) => (
            <li key={item.user.id} className="flex items-start gap-2 rounded-lg bg-brand-50/60 px-3 py-2 ring-1 ring-brand-100">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-900">{item.user.name}</p>
                <p className="truncate text-xs text-slate-500">{item.user.email}</p>
              </div>
              <div className="w-32 shrink-0">
                <Input
                  id={`account-number-${item.user.id}`}
                  aria-label={`${item.user.name} okul numarası`}
                  placeholder={item.knownNumber ? item.knownNumber : 'Okul no'}
                  value={item.student_number}
                  onChange={(event) => setNumber(item.user.id, event.target.value)}
                />
              </div>
              <button
                type="button"
                onClick={() => remove(item.user.id)}
                aria-label={`${item.user.name} hesabını listeden çıkar`}
                className="mt-1.5 rounded-md p-1 text-slate-400 hover:bg-white hover:text-slate-700"
              >
                <CloseIcon className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {isOpen ? (
        <div className="mt-3 space-y-2">
          <div className="flex items-center gap-2">
            <SearchInput
              id="classroom-account-search"
              placeholder="İsim veya e-posta ile hesap ara"
              value={search}
              onChange={setSearch}
              className="flex-1"
            />
            <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
              Kapat
            </Button>
          </div>
          <div className="max-h-48 overflow-y-auto rounded-lg ring-1 ring-slate-200">
            {isFetching && users.length === 0 ? (
              <div className="flex items-center gap-2 px-3 py-3 text-sm text-slate-500">
                <Spinner className="size-4" /> Aranıyor…
              </div>
            ) : null}
            {!isFetching && users.length === 0 ? (
              <p className="px-3 py-3 text-sm text-slate-500">
                {organizationId === null ? 'Kuruma bağlı olmayan hesap bulunamadı.' : 'Bu kurumda eklenebilecek hesap bulunamadı.'}
              </p>
            ) : null}
            {users.map((user) => (
              <button
                key={user.id}
                type="button"
                onClick={() => add(user)}
                className="block w-full border-b border-slate-100 px-3 py-2 text-left last:border-0 hover:bg-slate-50"
              >
                <span className="block text-sm font-medium text-slate-900">{user.name}</span>
                <span className="block text-xs text-slate-500">
                  {user.email}
                  {user.classrooms && user.classrooms.length > 0
                    ? ` · Sınıf: ${user.classrooms.map((classroom) => classroom.name).join(', ')}`
                    : ''}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}
