import { ListStatus } from '../../components/ui/ListStatus'
import { Modal } from '../../components/ui/Modal'
import type { Capability, CapabilityRevision, CapabilitySnapshot } from '../../types/panel'
import { formatDateTime } from '../../utils/format'
import { useCapabilityRevisionsQuery } from './capabilities.queries'
import { capabilityEventLabels, capabilityRoleLabels } from './capabilityLabels'

const fields: { key: keyof CapabilitySnapshot; label: string }[] = [
  { key: 'name', label: 'Ad' },
  { key: 'description', label: 'Ne zaman kullanılacak' },
  { key: 'instructions', label: 'Nasıl davranacak' },
  { key: 'roles', label: 'Roller' },
  { key: 'is_active', label: 'Durum' },
  { key: 'sources', label: 'Kaynaklar' },
  { key: 'parameters', label: 'Bilgi ayarları' },
]

function textOf(snapshot: CapabilitySnapshot | null, field: keyof CapabilitySnapshot): string {
  if (snapshot === null) return ''

  switch (field) {
    case 'roles':
      return snapshot.roles.map((role) => capabilityRoleLabels[role]).join(', ')
    case 'is_active':
      return snapshot.is_active ? 'Açık' : 'Kapalı'
    case 'sources':
      return snapshot.sources.join(', ')
    case 'parameters':
      return Object.entries(snapshot.parameters)
        .map(([name, setting]) =>
          [
            name,
            setting.default === undefined ? null : `varsayılan ${setting.default}`,
            setting.must_ask ? 'mutlaka sor' : null,
            setting.description ?? null,
          ]
            .filter(Boolean)
            .join(' · '),
        )
        .join('\n')
    default:
      return snapshot[field] ?? ''
  }
}

function changesOf(revision: CapabilityRevision) {
  return fields
    .map(({ key, label }) => ({ label, before: textOf(revision.before, key), after: textOf(revision.after, key) }))
    .filter(({ before, after }) => before !== after)
}

export function CapabilityHistoryModal({ capability, onClose }: { capability: Capability; onClose: () => void }) {
  const { data: revisions = [], isPending, isError, error } = useCapabilityRevisionsQuery(capability.key)

  return (
    <Modal onClose={onClose} title="Değişiklik geçmişi" description={capability.name} size="lg">
      <ListStatus
        isPending={isPending}
        isError={isError}
        error={error}
        isEmpty={revisions.length === 0}
        emptyTitle="Henüz değişiklik yok"
        emptyDescription="Bu yetenek varsayılan haliyle kullanılıyor."
      >
        <ol className="space-y-5">
          {revisions.map((revision) => (
            <li key={revision.id} className="border-b border-slate-100 pb-5 last:border-0 last:pb-0">
              <p className="text-sm font-medium text-slate-900">{capabilityEventLabels[revision.event]}</p>
              <p className="text-xs text-slate-500">
                {formatDateTime(revision.created_at)} · {revision.changed_by ?? 'Silinmiş hesap'}
              </p>
              <dl className="mt-3 space-y-3 text-sm">
                {changesOf(revision).map((change) => (
                  <div key={change.label}>
                    <dt className="text-xs font-medium text-slate-500">{change.label}</dt>
                    {change.before ? (
                      <dd className="mt-0.5 whitespace-pre-wrap text-slate-400 line-through">{change.before}</dd>
                    ) : null}
                    {change.after ? <dd className="mt-0.5 whitespace-pre-wrap text-slate-900">{change.after}</dd> : null}
                  </div>
                ))}
              </dl>
            </li>
          ))}
        </ol>
      </ListStatus>
    </Modal>
  )
}
