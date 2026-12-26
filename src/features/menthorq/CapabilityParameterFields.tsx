import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import type { CapabilityParameter } from '../../types/panel'
import { capabilityValueLabel } from './capabilityLabels'

export interface ParameterDraft {
  description: string
  default: string
  must_ask: boolean
}

/** The inputs MenthorQ fills in. Their types and limits stay in code. */
export function CapabilityParameterFields({
  parameters,
  values,
  errors,
  onChange,
}: {
  parameters: CapabilityParameter[]
  values: Record<string, ParameterDraft>
  errors: Record<string, string>
  onChange: (name: string, value: ParameterDraft) => void
}) {
  return (
    <section>
      <h3 className="text-sm font-medium text-slate-700">Kullandığı bilgiler</h3>
      <p className="mt-0.5 mb-2 text-xs text-slate-500">
        Varsayılan değer, kullanıcı söylemediğinde sormadan kullanılır. Açıklamayı boş bırakırsanız ilk hali geçerli olur.
      </p>
      {errors.parameters ? <p className="mb-2 text-sm text-rose-600">{errors.parameters}</p> : null}
      <ul className="divide-y divide-slate-100 rounded-lg ring-1 ring-slate-200">
        {parameters.map((parameter) => {
          const value = values[parameter.name]
          const id = `capability-parameter-${parameter.name}`

          return (
            <li key={parameter.name} className="grid gap-3 p-4 md:grid-cols-[minmax(0,1fr)_200px]">
              <Input
                id={id}
                label={parameter.label}
                maxLength={500}
                placeholder={parameter.default_description}
                value={value.description}
                onChange={(event) => onChange(parameter.name, { ...value, description: event.target.value })}
                error={errors[`parameters.${parameter.name}.description`]}
              />
              <div className="space-y-2">
                {parameter.can_have_default ? (
                  parameter.enum ? (
                    <Select
                      id={`${id}-default`}
                      label="Varsayılan"
                      disabled={value.must_ask}
                      value={value.default}
                      onChange={(event) => onChange(parameter.name, { ...value, default: event.target.value })}
                      error={errors[`parameters.${parameter.name}.default`]}
                    >
                      <option value="">Yok</option>
                      {parameter.enum.map((option) => (
                        <option key={option} value={option}>
                          {capabilityValueLabel(option)}
                        </option>
                      ))}
                    </Select>
                  ) : (
                    <Input
                      id={`${id}-default`}
                      label="Varsayılan"
                      type={parameter.type === 'integer' ? 'number' : 'text'}
                      min={parameter.min ?? undefined}
                      max={parameter.max ?? undefined}
                      placeholder="Yok"
                      disabled={value.must_ask}
                      value={value.default}
                      onChange={(event) => onChange(parameter.name, { ...value, default: event.target.value })}
                      error={errors[`parameters.${parameter.name}.default`]}
                    />
                  )
                ) : null}
                {parameter.can_must_ask ? (
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      className="size-4 rounded border-slate-300 accent-brand-600"
                      checked={value.must_ask}
                      onChange={(event) =>
                        onChange(parameter.name, {
                          ...value,
                          must_ask: event.target.checked,
                          default: event.target.checked ? '' : value.default,
                        })
                      }
                    />
                    Mutlaka sor
                  </label>
                ) : null}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
