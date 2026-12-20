import { useState, type FormEvent } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Modal } from '../../components/ui/Modal'
import { SearchInput } from '../../components/ui/SearchInput'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { normalizeApiError } from '../../lib/api'
import type { PanelMaster } from '../../types/panel'
import { cn } from '../../utils/cn'
import { useAddRosterStudentMutation, useMasterOptions } from '../masters/masters.queries'

/** Assigns a student account to an educator by adding it to their roster. */
export function AssignMasterModal({
  student,
  onClose,
}: {
  student: { id: number; name: string }
  onClose: () => void
}) {
  const [search, setSearch] = useState('')
  const debounced = useDebouncedValue(search, 300)
  const { data: masters = [], isFetching } = useMasterOptions(debounced)
  const mutation = useAddRosterStudentMutation()

  const [master, setMaster] = useState<PanelMaster | null>(null)
  const [studentNumber, setStudentNumber] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)

    const nextErrors: Record<string, string> = {}

    if (!master) {
      nextErrors.master = 'Bir eğitimci seçin.'
    }

    if (studentNumber.trim() === '') {
      nextErrors.student_number = 'Okul numarası zorunludur.'
    }

    setErrors(nextErrors)

    if (!master || Object.keys(nextErrors).length > 0) {
      return
    }

    try {
      await mutation.mutateAsync({
        masterId: master.id,
        payload: { user_id: student.id, name: student.name, student_number: studentNumber.trim() },
      })
      onClose()
    } catch (error) {
      const normalized = normalizeApiError(error)
      setFormError(normalized.message)
      setErrors(Object.fromEntries(Object.entries(normalized.fieldErrors).map(([key, value]) => [key, value[0]])))
    }
  }

  return (
    <Modal onClose={onClose} title="Eğitimciye ata" description={student.name}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError ? <Alert>{formError}</Alert> : null}

        <div>
          <p className="mb-1.5 text-sm font-medium text-slate-700">Eğitimci</p>
          {master ? (
            <div className="flex items-center justify-between gap-3 rounded-lg bg-emerald-50 px-3 py-2 ring-1 ring-emerald-200">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900">{master.name}</p>
                <p className="truncate text-xs text-slate-500">
                  {master.email}
                  {master.organization ? ` · ${master.organization.name}` : ''}
                </p>
              </div>
              <button type="button" onClick={() => setMaster(null)} className="text-xs font-medium text-emerald-700">
                Değiştir
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <SearchInput id="master-picker" placeholder="Eğitimci ara" value={search} onChange={setSearch} />
              <div className="max-h-56 overflow-y-auto rounded-lg ring-1 ring-slate-200">
                {masters.length === 0 ? (
                  <p className="px-3 py-3 text-sm text-slate-500">{isFetching ? 'Aranıyor…' : 'Eğitimci bulunamadı.'}</p>
                ) : null}
                {masters.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setMaster(option)}
                    className={cn('block w-full border-b border-slate-100 px-3 py-2 text-left last:border-0 hover:bg-slate-50')}
                  >
                    <span className="block text-sm font-medium text-slate-900">{option.name}</span>
                    <span className="block text-xs text-slate-500">
                      {option.email}
                      {option.organization ? ` · ${option.organization.name}` : ''}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {errors.master ? <p className="mt-1.5 text-sm text-rose-600">{errors.master}</p> : null}
          {errors.user_id ? <p className="mt-1.5 text-sm text-rose-600">{errors.user_id}</p> : null}
        </div>

        <Input
          id="assign-number"
          label="Okul numarası"
          value={studentNumber}
          onChange={(event) => setStudentNumber(event.target.value)}
          error={errors.student_number}
        />

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose} disabled={mutation.isPending}>
            Vazgeç
          </Button>
          <Button type="submit" isLoading={mutation.isPending}>
            Ata
          </Button>
        </div>
      </form>
    </Modal>
  )
}
