import { useState } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { normalizeApiError } from '../../lib/api'
import type { CapabilityPayload, CapabilityRole } from '../../types/panel'
import { useRehearseCapabilityMutation } from './capabilities.queries'
import { capabilityRoleLabels } from './capabilityLabels'

/** Tries the unsaved capability with a sample message; nothing real is read or created. */
export function CapabilityRehearsalPanel({ capabilityKey, draft }: { capabilityKey: string | null; draft: CapabilityPayload }) {
  const mutation = useRehearseCapabilityMutation()
  const [message, setMessage] = useState('')
  const [chosenRole, setChosenRole] = useState<CapabilityRole | null>(null)
  const role = chosenRole !== null && draft.roles.includes(chosenRole) ? chosenRole : draft.roles[0]
  const canTry = role !== undefined && message.trim() !== '' && !mutation.isPending

  const onTry = () => {
    if (canTry) {
      mutation.mutate({ key: capabilityKey, role, message: message.trim(), draft })
    }
  }

  const error = mutation.isError ? normalizeApiError(mutation.error) : null

  return (
    <section className="space-y-3 rounded-lg bg-slate-50 p-4 ring-1 ring-slate-200">
      <div>
        <h3 className="text-sm font-medium text-slate-700">Kaydetmeden dene</h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Örnek bir mesaj yazın; MenthorQ'nun hangi yeteneği seçtiğini görün. Gerçek veri okunmaz, kayıt oluşmaz.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_160px_auto]">
        <Input
          id="capability-rehearsal-message"
          aria-label="Örnek mesaj"
          maxLength={1000}
          placeholder="Örn. Son sınavımda hangi konularda zorlandım?"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          onKeyDown={(event) => {
            // Enter tries the draft instead of saving the form.
            if (event.key === 'Enter') {
              event.preventDefault()
              onTry()
            }
          }}
        />
        <Select
          id="capability-rehearsal-role"
          aria-label="Deneyen rol"
          disabled={draft.roles.length === 0}
          value={role ?? ''}
          onChange={(event) => setChosenRole(event.target.value as CapabilityRole)}
        >
          {draft.roles.map((item) => (
            <option key={item} value={item}>
              {capabilityRoleLabels[item]}
            </option>
          ))}
        </Select>
        <Button variant="secondary" isLoading={mutation.isPending} disabled={!canTry} onClick={onTry}>
          Dene
        </Button>
      </div>

      {error ? <Alert>{Object.values(error.fieldErrors)[0]?.[0] ?? error.message}</Alert> : null}
      {mutation.data ? (
        <dl className="space-y-3 text-sm">
          <div>
            <dt className="text-xs font-medium text-slate-500">Seçtiği yetenekler</dt>
            <dd className="mt-1 space-y-1 text-slate-900">
              {mutation.data.calls.length === 0
                ? 'Hiçbiri; doğrudan yanıtladı.'
                : mutation.data.calls.map((call, index) => (
                    <p key={index}>
                      <span className="font-medium">{call.name}</span>
                      {Object.keys(call.input).length > 0 ? (
                        <span className="text-slate-500">
                          {' '}
                          {Object.entries(call.input)
                            .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : String(value)}`)
                            .join(' · ')}
                        </span>
                      ) : null}
                    </p>
                  ))}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Yanıtı</dt>
            <dd className="mt-1 whitespace-pre-wrap text-slate-900">{mutation.data.reply}</dd>
          </div>
        </dl>
      ) : null}
    </section>
  )
}
