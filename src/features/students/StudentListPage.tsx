import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Alert } from '../../components/ui/Alert'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Input } from '../../components/ui/Input'
import { Pagination } from '../../components/ui/Pagination'
import { Select } from '../../components/ui/Select'
import { Spinner } from '../../components/ui/Spinner'
import { TableWrapper, Td, Th } from '../../components/ui/Table'
import { SearchIcon } from '../../components/ui/icons'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { normalizeApiError } from '../../lib/api'
import { formatDate, formatNumber, formatText } from '../../utils/format'
import {
  educationLevelLabels,
  educationLevelOptions,
  labelFor,
  userStatusLabels,
  userStatusOptions,
  userStatusTones,
} from '../../utils/labels'
import { useStudentsQuery } from './students.queries'

const PER_PAGE_OPTIONS = [15, 25, 50, 100]
const DEFAULT_PER_PAGE = 15

function readPositiveInt(value: string | null, fallback: number): number {
  const parsed = Number(value)

  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}

export function StudentListPage() {
  const [searchParams, setSearchParams] = useSearchParams()

  const page = readPositiveInt(searchParams.get('page'), 1)
  const perPage = readPositiveInt(searchParams.get('per_page'), DEFAULT_PER_PAGE)
  const search = searchParams.get('search') ?? ''
  const status = searchParams.get('status') ?? ''
  const educationLevel = searchParams.get('education_level') ?? ''

  const [searchInput, setSearchInput] = useState(() => searchParams.get('search') ?? '')
  const debouncedSearch = useDebouncedValue(searchInput, 400)

  const applyParam = useCallback(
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

  useEffect(() => {
    if (debouncedSearch === search) {
      return
    }

    applyParam('search', debouncedSearch)
  }, [debouncedSearch, search, applyParam])

  const filters = useMemo(
    () => ({
      page,
      per_page: perPage,
      search: search || undefined,
      status: status || undefined,
      education_level: educationLevel || undefined,
    }),
    [page, perPage, search, status, educationLevel],
  )

  const { data, isPending, isError, error, isFetching } = useStudentsQuery(filters)

  const hasFilters = Boolean(search || status || educationLevel)

  const clearFilters = useCallback(() => {
    setSearchInput('')
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete('search')
        next.delete('status')
        next.delete('education_level')
        next.delete('page')

        return next
      },
      { replace: true },
    )
  }, [setSearchParams])

  const students = data?.data ?? []
  const paginate = data?.meta?.paginate
  const showLoading = !isError && isPending
  const showEmpty = !isError && !isPending && students.length === 0

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          {paginate
            ? `${formatNumber(paginate.total)} öğrenci bulundu.`
            : 'Öğrenci hesaplarını arayın, filtreleyin ve inceleyin.'}
        </p>
        {isFetching && !isPending ? (
          <span className="text-xs text-slate-400">Güncelleniyor…</span>
        ) : null}
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative lg:w-72">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
              <SearchIcon />
            </span>
            <Input
              id="student-search"
              aria-label="Öğrenci ara"
              placeholder="İsim veya e-posta ara"
              className="pl-9"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
          </div>

          <Select
            id="status-filter"
            aria-label="Durum"
            className="lg:w-44"
            value={status}
            onChange={(event) => applyParam('status', event.target.value)}
          >
            <option value="">Tüm durumlar</option>
            {userStatusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>

          <Select
            id="education-filter"
            aria-label="Sınıf veya hedef"
            className="lg:w-48"
            value={educationLevel}
            onChange={(event) => applyParam('education_level', event.target.value)}
          >
            <option value="">Tüm sınıf/hedefler</option>
            {educationLevelOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>

          <Select
            id="per-page"
            aria-label="Sayfa boyutu"
            className="lg:w-36"
            value={String(perPage)}
            onChange={(event) => applyParam('per_page', event.target.value)}
          >
            {PER_PAGE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {size} / sayfa
              </option>
            ))}
          </Select>

          {hasFilters ? (
            <Button variant="ghost" onClick={clearFilters} className="lg:ml-auto">
              Filtreleri temizle
            </Button>
          ) : null}
        </div>
      </Card>

      {isError ? (
        <Alert>{normalizeApiError(error).message}</Alert>
      ) : (
        <Card>
          {showLoading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
              <Spinner className="size-5 text-brand-600" />
              Öğrenciler yükleniyor…
            </div>
          ) : null}

          {showEmpty ? (
            <EmptyState
              title="Öğrenci bulunamadı"
              description={
                hasFilters
                  ? 'Arama kriterlerinize uyan öğrenci yok. Filtreleri temizleyip tekrar deneyin.'
                  : 'Henüz kayıtlı öğrenci bulunmuyor.'
              }
              action={
                hasFilters ? (
                  <Button variant="secondary" size="sm" onClick={clearFilters}>
                    Filtreleri temizle
                  </Button>
                ) : undefined
              }
            />
          ) : null}

          {students.length > 0 ? (
            <>
              <TableWrapper>
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50">
                    <tr>
                      <Th>Öğrenci</Th>
                      <Th>Durum</Th>
                      <Th>Sınıf / Hedef</Th>
                      <Th className="text-right">Yaş</Th>
                      <Th>Kurum</Th>
                      <Th className="text-right">Görüşme</Th>
                      <Th>Kayıt tarihi</Th>
                      <Th />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {students.map((student) => (
                      <tr key={student.id} className="transition-colors hover:bg-slate-50">
                        <Td>
                          <Link
                            to={`/students/${student.id}`}
                            className="font-medium text-slate-900 hover:text-brand-700"
                          >
                            {student.name}
                          </Link>
                          <p className="text-xs text-slate-500">{student.email}</p>
                        </Td>
                        <Td>
                          <Badge tone={userStatusTones[student.status]}>
                            {labelFor(userStatusLabels, student.status)}
                          </Badge>
                        </Td>
                        <Td>{labelFor(educationLevelLabels, student.education_level)}</Td>
                        <Td className="text-right tabular-nums">{formatText(student.age)}</Td>
                        <Td>{student.organization?.name ?? '—'}</Td>
                        <Td className="text-right tabular-nums">
                          {formatNumber(student.conversations_count)}
                        </Td>
                        <Td className="whitespace-nowrap text-slate-500">
                          {formatDate(student.created_at)}
                        </Td>
                        <Td className="text-right">
                          <Link
                            to={`/students/${student.id}`}
                            className="font-medium text-brand-700 hover:text-brand-800"
                          >
                            Detay
                          </Link>
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrapper>

              {paginate ? (
                <Pagination
                  meta={paginate}
                  onPageChange={(nextPage) => applyParam('page', String(nextPage), false)}
                />
              ) : null}
            </>
          ) : null}
        </Card>
      )}
    </div>
  )
}
