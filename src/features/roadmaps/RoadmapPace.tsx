import { Badge, type BadgeTone } from '../../components/ui/Badge'
import type { RoadmapPace as Pace, RoadmapProgress } from '../../types/panel'

const tones: Record<Pace, BadgeTone> = {
  behind: 'warning',
  on_track: 'brand',
  ahead: 'success',
  completed: 'success',
  finished: 'neutral',
}

export function RoadmapPace({ progress }: { progress: RoadmapProgress }) {
  return (
    <Badge tone={tones[progress.pace]}>
      {progress.pace === 'behind' ? `${progress.weeks_behind} hafta geride` : progress.pace_label}
    </Badge>
  )
}

/** Done share as the bar, the share the plan expects by now as the mark. */
export function RoadmapBar({ progress }: { progress: RoadmapProgress }) {
  return (
    <div className="flex items-center gap-2">
      <div className="relative h-2 w-28 rounded-full bg-slate-200" title={`Planda bugüne kadar %${progress.planned_percent}`}>
        <div className="h-full rounded-full bg-brand-600" style={{ width: `${progress.percent}%` }} />
        {progress.planned_percent > 0 && progress.planned_percent < 100 ? (
          <span className="absolute -inset-y-1 w-0.5 bg-amber-500" style={{ left: `${progress.planned_percent}%` }} />
        ) : null}
      </div>
      <span className="text-xs tabular-nums text-slate-600">%{progress.percent}</span>
    </div>
  )
}
