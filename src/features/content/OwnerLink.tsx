import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import type { ExamOwner } from '../../types/panel'
import { labelFor, ownerTypeLabels } from '../../utils/labels'

/** The exam owner's name, linking to the educator or student profile. */
export function OwnerLink({ owner, onNavigate }: { owner: ExamOwner; onNavigate?: () => void }) {
  const to = owner.type === 'master' ? `/masters/${owner.id}` : `/students/${owner.id}`

  return (
    <div className="flex flex-col items-start gap-1">
      <Link
        to={to}
        onClick={onNavigate}
        className="font-medium text-slate-800 hover:text-brand-700"
      >
        {owner.name ?? `#${owner.id}`}
      </Link>
      <Badge tone={owner.type === 'master' ? 'success' : 'neutral'}>
        {labelFor(ownerTypeLabels, owner.type)}
      </Badge>
    </div>
  )
}
