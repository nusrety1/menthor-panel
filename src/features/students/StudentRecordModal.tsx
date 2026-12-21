import { useState } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { Spinner } from '../../components/ui/Spinner'
import { normalizeApiError } from '../../lib/api'
import { useAuth } from '../auth/useAuth'
import { PaperViewerModal } from '../content/PaperViewerModal'
import { RosterStudentDetailModal } from '../masters/MasterRosterTab'
import { useRosterStudentQuery } from '../masters/masters.queries'
import { RosterStudentFormModal } from '../masters/RosterStudentFormModal'

/**
 * A student without an app account, opened from the student list: the
 * educator's roster record with its graded papers. A global administrator can
 * link it to an app account (or edit its name and number).
 */
export function StudentRecordModal({ recordId, onClose }: { recordId: number; onClose: () => void }) {
  const { isSuperAdmin } = useAuth()
  const { data: record, isPending, isError, error } = useRosterStudentQuery(recordId)
  const [isEditing, setEditing] = useState(false)
  const [paperId, setPaperId] = useState<number | null>(null)

  if (isPending || isError || !record) {
    return (
      <Modal onClose={onClose} title="Öğrenci kaydı" size="lg">
        {isError ? (
          <Alert>{normalizeApiError(error).message}</Alert>
        ) : (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
            <Spinner className="size-5 text-brand-600" /> Kayıt yükleniyor…
          </div>
        )}
      </Modal>
    )
  }

  if (paperId !== null) {
    return <PaperViewerModal paperId={paperId} onClose={() => setPaperId(null)} />
  }

  if (isEditing) {
    return (
      <RosterStudentFormModal
        masterId={record.master?.id ?? 0}
        masterName={record.master?.name}
        student={record}
        onClose={() => setEditing(false)}
      />
    )
  }

  return (
    <RosterStudentDetailModal
      student={record}
      onClose={onClose}
      onOpenPaper={setPaperId}
      actions={
        isSuperAdmin ? (
          <Button onClick={() => setEditing(true)}>{record.user ? 'Kaydı düzenle' : 'Uygulama hesabına bağla'}</Button>
        ) : (
          <p className="text-xs text-slate-500">Hesap bağlama işlemini genel yönetici yapabilir.</p>
        )
      }
    />
  )
}
