import { ListStatus } from '../../components/ui/ListStatus'
import { Modal } from '../../components/ui/Modal'
import type { RoadmapWeek } from '../../types/panel'
import { cn } from '../../utils/cn'
import { formatDate } from '../../utils/format'
import { RoadmapBar, RoadmapPace } from './RoadmapPace'
import { useRoadmapDetailQuery } from './roadmaps.queries'

const weekStyles: Record<RoadmapWeek['state'], string> = {
  done: 'border-brand-200 bg-brand-50',
  missed: 'border-amber-300 bg-amber-50',
  current: 'border-brand-600 bg-white ring-1 ring-brand-600',
  upcoming: 'border-slate-200 bg-white',
}

const weekLabels: Record<RoadmapWeek['state'], string> = {
  done: 'Tamamlandı',
  missed: 'Eksik kaldı',
  current: 'Bu hafta',
  upcoming: 'Sırada',
}

/** One student's plan: progress by section and every week with its topics. */
export function RoadmapDetailModal({ roadmapId, onClose }: { roadmapId: number; onClose: () => void }) {
  const { data: roadmap, isPending, isError, error } = useRoadmapDetailQuery(roadmapId)

  return (
    <Modal
      onClose={onClose}
      title={roadmap ? `${roadmap.user?.name ?? 'Öğrenci'} · ${roadmap.exam.name}` : 'Yol haritası'}
      description={roadmap?.user?.email}
      size="xl"
    >
      <ListStatus isPending={isPending} isError={isError} error={error} isEmpty={false} loadingLabel="Yol haritası yükleniyor…" emptyTitle="">
        {roadmap ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600">
              <RoadmapPace progress={roadmap.progress} />
              <RoadmapBar progress={roadmap.progress} />
              <span>
                {roadmap.current_week}/{roadmap.total_weeks}. hafta
              </span>
              <span>Hedef: {formatDate(roadmap.target_date)}</span>
              <span>{roadmap.days_left} gün kaldı</span>
              <span>
                {roadmap.daily_minutes
                  ? `Günde ${(roadmap.daily_minutes / 60).toLocaleString('tr-TR')} saat, haftada ${roadmap.study_days} gün`
                  : 'Çalışma süresi girilmemiş'}
              </span>
              {roadmap.daily_minutes ? (
                <span className={roadmap.topic_time_percent < 50 ? 'font-medium text-amber-700' : undefined}>
                  Konulara önerilen sürenin %{roadmap.topic_time_percent} kadarı ayrıldı
                </span>
              ) : null}
            </div>

            <section>
              <h3 className="mb-2 text-sm font-semibold text-slate-900">Dersler</h3>
              <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 text-sm">
                {roadmap.progress.sections.map((section) => (
                  <li key={section.name} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2">
                    <span className="min-w-40 flex-1 font-medium text-slate-900">{section.name}</span>
                    <span className="text-slate-500">
                      {section.topics_done}/{section.topics_total} konu
                    </span>
                    <span className={cn('w-28 text-right', section.weeks_behind > 0 ? 'font-medium text-amber-700' : 'text-slate-500')}>
                      {section.weeks_behind > 0 ? `${section.weeks_behind} hafta geride` : 'Plana uygun'}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h3 className="mb-2 text-sm font-semibold text-slate-900">Haftalar</h3>
              <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {(roadmap.weeks ?? []).map((week) => (
                  <li key={week.number} className={cn('rounded-xl border p-3', weekStyles[week.state])}>
                    <p className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="font-semibold text-slate-900">
                        {week.number}. hafta{week.phase === 'revision' ? ' · Tekrar' : ''}
                      </span>
                      <span className="text-xs text-slate-500">{weekLabels[week.state]}</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDate(week.starts_on)} – {formatDate(week.ends_on)}
                    </p>
                    <ul className="mt-2 space-y-1 text-sm">
                      {week.items.map((item) => (
                        <li key={item.id} className={item.completed_at ? 'text-slate-400 line-through' : 'text-slate-700'}>
                          {item.topic.name}
                          <span className="ml-1 text-xs text-slate-400">{item.section}</span>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        ) : null}
      </ListStatus>
    </Modal>
  )
}
