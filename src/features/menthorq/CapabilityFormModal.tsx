import { useState, type FormEvent } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Modal } from '../../components/ui/Modal'
import { Textarea } from '../../components/ui/Textarea'
import { normalizeApiError } from '../../lib/api'
import type { Capability, CapabilityPayload, CapabilityRole } from '../../types/panel'
import { CapabilityParameterFields, type ParameterDraft } from './CapabilityParameterFields'
import { CapabilityRehearsalPanel } from './CapabilityRehearsalPanel'
import { useRemoveCapabilityMutation, useSaveCapabilityMutation } from './capabilities.queries'
import { capabilityRoleLabels, capabilityRoles } from './capabilityLabels'

const checkboxClass = 'size-4 rounded border-slate-300 accent-brand-600 disabled:opacity-40'

export function CapabilityFormModal({
  capability,
  capabilities,
  onClose,
}: {
  capability: Capability | null
  capabilities: Capability[]
  onClose: () => void
}) {
  const saveMutation = useSaveCapabilityMutation()
  const removeMutation = useRemoveCapabilityMutation()
  const isCustom = capability === null || capability.type === 'custom'
  const readySources = capabilities.filter((item) => item.type === 'built_in')

  const [name, setName] = useState(capability?.name ?? '')
  const [description, setDescription] = useState(capability?.description ?? '')
  const [instructions, setInstructions] = useState(capability?.instructions ?? '')
  const [roles, setRoles] = useState<CapabilityRole[]>(capability?.roles ?? [])
  const [isActive, setIsActive] = useState(capability?.is_active ?? true)
  const [sources, setSources] = useState<string[]>(capability?.sources ?? [])
  const [parameters, setParameters] = useState<Record<string, ParameterDraft>>(() =>
    Object.fromEntries(
      (capability?.parameters ?? []).map((parameter) => [
        parameter.name,
        {
          description: parameter.description,
          default: parameter.default === null ? '' : String(parameter.default),
          must_ask: parameter.must_ask,
        },
      ]),
    ),
  )
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)

  /** For a composed capability: only the roles every chosen source is open to. */
  const allowedRoles = isCustom
    ? capabilityRoles.filter((role) =>
        sources.every((key) => readySources.find((source) => source.key === key)?.allowed_roles?.includes(role) ?? false),
      )
    : (capability.allowed_roles ?? [])
  const chosenRoles = roles.filter((role) => allowedRoles.includes(role))

  const draft: CapabilityPayload = {
    name: name.trim(),
    description: description.trim(),
    instructions: instructions.trim() || null,
    roles: chosenRoles,
    is_active: isActive,
    ...(isCustom
      ? { sources }
      : {
          parameters: Object.fromEntries(
            Object.entries(parameters).map(([key, value]) => [key, { ...value, default: value.default === '' ? null : value.default }]),
          ),
        }),
  }

  const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((item) => item !== value) : [...list, value])

  const showError = (error: unknown) => {
    const normalized = normalizeApiError(error)
    setFormError(normalized.message)
    setErrors(Object.fromEntries(Object.entries(normalized.fieldErrors).map(([key, value]) => [key, value[0]])))
  }

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)
    setErrors({})

    try {
      await saveMutation.mutateAsync({ key: capability?.key ?? null, payload: draft })
      onClose()
    } catch (error) {
      showError(error)
    }
  }

  const onRemove = async () => {
    if (capability === null) return
    setFormError(null)

    try {
      await removeMutation.mutateAsync(capability.key)
      onClose()
    } catch (error) {
      showError(error)
    }
  }

  return (
    <Modal onClose={onClose} title={capability ? capability.name : 'Yeni yetenek'} size="xl">
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {formError ? <Alert>{formError}</Alert> : null}

        <Input id="capability-name" label="Ad" maxLength={100} value={name} onChange={(event) => setName(event.target.value)} error={errors.name} />
        <div>
          <Textarea
            id="capability-description"
            label="Ne zaman kullanılacak?"
            rows={3}
            maxLength={1500}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            error={errors.description}
          />
          <p className="mt-1.5 text-xs text-slate-500">MenthorQ bu yeteneği seçerken bu açıklamayı okur.</p>
        </div>
        <Textarea
          id="capability-instructions"
          label="Nasıl davranacak? (isteğe bağlı)"
          rows={4}
          maxLength={4000}
          placeholder="Örn. Önce zayıf konuları sırala, sonra çalışmaya hangisinden başlayacağını öner."
          value={instructions}
          onChange={(event) => setInstructions(event.target.value)}
          error={errors.instructions}
        />

        {isCustom ? (
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-slate-700">Kullanacağı kaynaklar</legend>
            <ul className="grid gap-x-4 rounded-lg p-2 ring-1 ring-slate-200 sm:grid-cols-2">
              {readySources.map((source) => (
                <li key={source.key}>
                  <label className="flex cursor-pointer items-start gap-3 rounded-md px-2 py-2 hover:bg-slate-50">
                    <input
                      type="checkbox"
                      className={`${checkboxClass} mt-0.5`}
                      checked={sources.includes(source.key)}
                      onChange={() => setSources(toggle(sources, source.key))}
                    />
                    <span className="min-w-0 text-sm">
                      <span className="block font-medium text-slate-900">{source.name}</span>
                      <span className="block text-xs text-slate-500">
                        {(source.allowed_roles ?? []).map((role) => capabilityRoleLabels[role]).join(', ')}
                        {source.is_active ? '' : ' · şu an kapalı'}
                      </span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
            <p className="mt-1.5 text-xs text-slate-500">Kaynaklardan biri kapatılırsa bu yetenek de çalışmaz.</p>
            {errors.sources ? <p className="mt-1.5 text-sm text-rose-600">{errors.sources}</p> : null}
          </fieldset>
        ) : null}

        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-slate-700">Kimler kullanabilir?</legend>
          <div className="flex flex-wrap gap-5">
            {capabilityRoles.map((role) => (
              <label key={role} className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  className={checkboxClass}
                  disabled={!allowedRoles.includes(role)}
                  checked={chosenRoles.includes(role)}
                  onChange={() => setRoles(toggle(chosenRoles, role))}
                />
                {capabilityRoleLabels[role]}
              </label>
            ))}
          </div>
          {allowedRoles.length < capabilityRoles.length ? (
            <p className="mt-1.5 text-xs text-slate-500">
              {allowedRoles.length === 0
                ? 'Seçilen kaynakların ortak bir rolü yok; kaynakları değiştirin.'
                : 'Diğer role açılamaz; kullandığı veri o role kapalı.'}
            </p>
          ) : null}
          {errors.roles ? <p className="mt-1.5 text-sm text-rose-600">{errors.roles}</p> : null}
        </fieldset>

        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" className={checkboxClass} checked={isActive} onChange={(event) => setIsActive(event.target.checked)} />
          Yetenek açık
        </label>

        {capability !== null && capability.parameters.length > 0 ? (
          <CapabilityParameterFields
            parameters={capability.parameters}
            values={parameters}
            errors={errors}
            onChange={(key, value) => setParameters((current) => ({ ...current, [key]: value }))}
          />
        ) : null}

        <CapabilityRehearsalPanel capabilityKey={capability?.key ?? null} draft={draft} />

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
          {capability !== null && capability.is_customized ? (
            confirmRemove ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm text-slate-600">{isCustom ? 'Bu yetenek silinsin mi?' : 'Tüm değişiklikler geri alınsın mı?'}</span>
                <Button variant="danger" size="sm" isLoading={removeMutation.isPending} onClick={onRemove}>
                  {isCustom ? 'Sil' : 'Varsayılana dön'}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirmRemove(false)}>
                  Vazgeç
                </Button>
              </div>
            ) : (
              <Button variant="ghost" onClick={() => setConfirmRemove(true)}>
                {isCustom ? 'Yeteneği sil' : 'Varsayılana dön'}
              </Button>
            )
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button variant="secondary" onClick={onClose}>
              Vazgeç
            </Button>
            <Button type="submit" isLoading={saveMutation.isPending}>
              Kaydet
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  )
}
