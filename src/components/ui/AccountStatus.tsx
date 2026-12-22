import type { UserStatus } from '../../types/panel'
import { labelFor, userStatusLabels, userStatusTones } from '../../utils/labels'
import { Badge } from './Badge'

/**
 * An account's status with whether its email is verified. An unverified
 * account is always passive (or banned) until its owner verifies.
 */
export function AccountStatus({ status, emailVerifiedAt }: { status: UserStatus; emailVerifiedAt: string | null }) {
  return (
    <div className="flex flex-col items-start gap-1">
      <Badge tone={userStatusTones[status]}>{labelFor(userStatusLabels, status)}</Badge>
      <span className={emailVerifiedAt ? 'text-xs whitespace-nowrap text-slate-500' : 'text-xs font-medium whitespace-nowrap text-amber-700'}>
        {emailVerifiedAt ? 'E-posta doğrulandı' : 'E-posta doğrulanmadı'}
      </span>
    </div>
  )
}
