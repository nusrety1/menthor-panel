import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { ListStatus } from '../../components/ui/ListStatus'
import { TableWrapper, Td, Th } from '../../components/ui/Table'
import { PlusIcon } from '../../components/ui/icons'
import type { Capability } from '../../types/panel'
import { formatDateTime } from '../../utils/format'
import { useAuth } from '../auth/useAuth'
import { CapabilityFormModal } from './CapabilityFormModal'
import { CapabilityHistoryModal } from './CapabilityHistoryModal'
import { useCapabilitiesQuery } from './capabilities.queries'
import { capabilityKindLabel, capabilityRoleLabels } from './capabilityLabels'

export function CapabilityListPage() {
  const { isSuperAdmin } = useAuth()

  return isSuperAdmin ? <CapabilityOverview /> : <Navigate to="/dashboard" replace />
}

function CapabilityOverview() {
  const [editing, setEditing] = useState<Capability | 'new' | null>(null)
  const [historyOf, setHistoryOf] = useState<Capability | null>(null)
  const { data: capabilities = [], isPending, isError, error } = useCapabilitiesQuery()

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-3xl text-sm text-slate-500">
          MenthorQ'nun sohbette hangi bilgilere bakabileceğini ve hangi işlemleri başlatabileceğini buradan yönetin.
          Değişiklikler bir sonraki mesajda geçerli olur.
        </p>
        <Button leftIcon={<PlusIcon />} onClick={() => setEditing('new')}>
          Yeni yetenek
        </Button>
      </div>

      <Card>
        <ListStatus
          isPending={isPending}
          isError={isError}
          error={error}
          isEmpty={capabilities.length === 0}
          loadingLabel="Yetenekler yükleniyor…"
          emptyTitle="Yetenek bulunamadı"
        >
          <TableWrapper>
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <Th>Yetenek</Th>
                  <Th>Tür</Th>
                  <Th>Roller</Th>
                  <Th>Durum</Th>
                  <Th>Son değişiklik</Th>
                  <Th />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {capabilities.map((capability) => (
                  <tr key={capability.key} className="transition-colors hover:bg-slate-50">
                    <Td className="max-w-md">
                      <p className="font-medium text-slate-900">{capability.name}</p>
                      <p className="mt-0.5 line-clamp-2 text-xs whitespace-normal text-slate-500">{capability.description}</p>
                    </Td>
                    <Td>
                      <Badge tone={capability.type === 'custom' ? 'brand' : capability.kind === 'action' ? 'warning' : 'neutral'}>
                        {capabilityKindLabel(capability)}
                      </Badge>
                    </Td>
                    <Td className="text-slate-600">
                      {capability.roles.map((role) => capabilityRoleLabels[role]).join(', ')}
                    </Td>
                    <Td>
                      <Badge tone={capability.is_active ? 'success' : 'neutral'}>{capability.is_active ? 'Açık' : 'Kapalı'}</Badge>
                    </Td>
                    <Td className="whitespace-nowrap text-slate-500">
                      {capability.is_customized ? (
                        <>
                          <p>{formatDateTime(capability.updated_at)}</p>
                          <p className="text-xs">{capability.updated_by}</p>
                        </>
                      ) : (
                        'Varsayılan'
                      )}
                    </Td>
                    <Td className="text-right whitespace-nowrap">
                      <Button variant="ghost" size="sm" onClick={() => setHistoryOf(capability)}>
                        Geçmiş
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setEditing(capability)}>
                        Düzenle
                      </Button>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrapper>
        </ListStatus>
      </Card>

      {editing !== null ? (
        <CapabilityFormModal
          capability={editing === 'new' ? null : editing}
          capabilities={capabilities}
          onClose={() => setEditing(null)}
        />
      ) : null}
      {historyOf !== null ? <CapabilityHistoryModal capability={historyOf} onClose={() => setHistoryOf(null)} /> : null}
    </div>
  )
}
