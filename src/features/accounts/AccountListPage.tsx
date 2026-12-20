import { useMemo, useState, type FormEvent } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FilterBar, FilterSelect } from '../../components/ui/FilterBar'
import { Input } from '../../components/ui/Input'
import { ListStatus } from '../../components/ui/ListStatus'
import { Modal } from '../../components/ui/Modal'
import { Pagination } from '../../components/ui/Pagination'
import { SearchInput } from '../../components/ui/SearchInput'
import { Select } from '../../components/ui/Select'
import { TableWrapper, Td, Th } from '../../components/ui/Table'
import { PlusIcon } from '../../components/ui/icons'
import { useAuth } from '../auth/useAuth'
import { useUrlFilters } from '../../hooks/useUrlFilters'
import { normalizeApiError } from '../../lib/api'
import type { PanelAccount, PanelAccountPayload } from '../../types/panel'
import type { UserStatus } from '../../types/panel'
import { labelFor, userStatusLabels, userStatusOptions, userStatusTones } from '../../utils/labels'
import { formatDate } from '../../utils/format'
import { useOrganizationOptions } from '../organizations/organizations.queries'
import { useAccountsQuery, useSaveAccountMutation } from './accounts.queries'

const FILTER_KEYS = ['status', 'organization_id'] as const

export function AccountListPage() {
  const filters = useUrlFilters(FILTER_KEYS)
  const values = filters.values
  const [editing, setEditing] = useState<PanelAccount | null | 'new'>(null)
  const { data: organizations = [] } = useOrganizationOptions()

  const params = useMemo(
    () => ({
      page: filters.page,
      per_page: filters.perPage,
      search: filters.search,
      status: values.status || undefined,
      organization_id: values.organization_id || undefined,
    }),
    [filters.page, filters.perPage, filters.search, values.status, values.organization_id],
  )

  const { data, isPending, isError, error } = useAccountsQuery(params)
  const accounts = data?.data ?? []
  const paginate = data?.meta?.paginate

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-3xl text-sm text-slate-500">
          
        </p>
        <Button leftIcon={<PlusIcon />} onClick={() => setEditing('new')}>
          Yeni panel kullanıcısı
        </Button>
      </div>

      <FilterBar
        hasFilters={filters.hasFilters}
        onClear={filters.clear}
        perPage={filters.perPage}
        onPerPageChange={(value) => filters.setParam('per_page', value)}
      >
        <SearchInput
          id="account-search"
          placeholder="İsim veya e-posta ara"
          value={filters.searchInput}
          onChange={filters.setSearchInput}
        />
        <FilterSelect
          id="account-organization-filter"
          label="Kurum"
          allLabel="Tüm hesaplar"
          value={values.organization_id}
          onChange={(value) => filters.setParam('organization_id', value)}
          options={[
            { value: 'none', label: 'Süper yönetici (kurumsuz)' },
            ...organizations.map((organization) => ({ value: organization.id, label: organization.name })),
          ]}
        />
        <FilterSelect
          id="account-status-filter"
          label="Durum"
          allLabel="Tüm durumlar"
          value={values.status}
          onChange={(value) => filters.setParam('status', value)}
          options={userStatusOptions}
        />
      </FilterBar>

      <Card>
        <ListStatus
          isPending={isPending}
          isError={isError}
          error={error}
          isEmpty={accounts.length === 0}
          loadingLabel="Panel kullanıcıları yükleniyor…"
          emptyTitle="Panel kullanıcısı bulunamadı"
          emptyDescription="Arama ölçütlerinizi değiştirin veya yeni bir hesap ekleyin."
        >
          <TableWrapper>
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <Th>Ad</Th>
                  <Th>E-posta</Th>
                  <Th>Rol / Kurum</Th>
                  <Th>Durum</Th>
                  <Th>Oluşturulma</Th>
                  <Th />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {accounts.map((account) => (
                  <tr key={account.id} className="transition-colors hover:bg-slate-50">
                    <Td className="font-medium text-slate-900">{account.name}</Td>
                    <Td className="text-slate-600">{account.email}</Td>
                    <Td>
                      {account.is_super_admin ? (
                        <Badge tone="brand">Süper yönetici</Badge>
                      ) : account.organization ? (
                        <Badge>{account.organization.name}</Badge>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </Td>
                    <Td>
                      <Badge tone={userStatusTones[account.status]}>
                        {labelFor(userStatusLabels, account.status)}
                      </Badge>
                    </Td>
                    <Td className="whitespace-nowrap text-slate-500">{formatDate(account.created_at)}</Td>
                    <Td className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => setEditing(account)}>
                        Düzenle
                      </Button>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrapper>
          {paginate ? <Pagination meta={paginate} onPageChange={filters.setPage} /> : null}
        </ListStatus>
      </Card>

      {editing !== null ? (
        <AccountFormModal account={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
      ) : null}
    </div>
  )
}

function AccountFormModal({ account, onClose }: { account: PanelAccount | null; onClose: () => void }) {
  const mutation = useSaveAccountMutation()
  const { user } = useAuth()
  const { data: organizations = [] } = useOrganizationOptions()
  const isSelf = account !== null && account.id === user?.id

  const [name, setName] = useState(account?.name ?? '')
  const [email, setEmail] = useState(account?.email ?? '')
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState<UserStatus>(account?.status ?? 'active')
  const [organizationId, setOrganizationId] = useState<string>(
    account?.organization ? String(account.organization.id) : '',
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)
    setErrors({})

    if (name.trim().length < 2) {
      setErrors({ name: 'Ad en az 2 karakter olmalıdır.' })

      return
    }

    if (account === null && password.trim().length < 6) {
      setErrors({ password: 'Parola en az 6 karakter olmalıdır.' })

      return
    }

    const payload: PanelAccountPayload = {
      name: name.trim(),
      email: email.trim(),
      status,
      organization_id: organizationId === '' ? null : Number(organizationId),
    }

    if (password.trim() !== '') {
      payload.password = password.trim()
    }

    try {
      await mutation.mutateAsync({ panelUserId: account?.id ?? null, payload })
      onClose()
    } catch (error) {
      const normalized = normalizeApiError(error)
      setFormError(normalized.message)
      setErrors(Object.fromEntries(Object.entries(normalized.fieldErrors).map(([key, value]) => [key, value[0]])))
    }
  }

  return (
    <Modal onClose={onClose} title={account ? 'Panel kullanıcısını düzenle' : 'Yeni panel kullanıcısı'}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError ? <Alert>{formError}</Alert> : null}

        <Input id="account-name" label="Ad soyad" value={name} onChange={(event) => setName(event.target.value)} error={errors.name} />
        <Input
          id="account-email"
          type="email"
          label="E-posta"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors.email}
        />
        <Input
          id="account-password"
          type="password"
          label={account ? 'Yeni parola' : 'Parola'}
          placeholder={account ? 'Değiştirmek istemiyorsanız boş bırakın' : 'En az 6 karakter'}
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            id="account-status"
            label="Durum"
            value={status}
            onChange={(event) => setStatus(event.target.value as UserStatus)}
            disabled={isSelf}
            error={errors.status}
          >
            {userStatusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>

          <Select
            id="account-organization"
            label="Kurum"
            value={organizationId}
            onChange={(event) => setOrganizationId(event.target.value)}
            disabled={isSelf}
            error={errors.organization_id}
          >
            <option value="">Süper yönetici (kurumsuz)</option>
            {organizations.map((organization) => (
              <option key={organization.id} value={organization.id}>
                {organization.name}
              </option>
            ))}
          </Select>
        </div>

        {isSelf ? (
          <p className="text-xs text-slate-500">
            Kendi hesabınızın durumunu veya kurumunu bu ekrandan değiştiremezsiniz.
          </p>
        ) : status !== 'active' ? (
          <p className="text-xs text-amber-600">
            Aktif olmayan bir hesap panele giriş yapamaz ve kaydedildiğinde mevcut oturumları sonlandırılır.
          </p>
        ) : null}

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose} disabled={mutation.isPending}>
            Vazgeç
          </Button>
          <Button type="submit" isLoading={mutation.isPending}>
            Kaydet
          </Button>
        </div>
      </form>
    </Modal>
  )
}
