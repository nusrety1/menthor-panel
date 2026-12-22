import { Card } from '../../components/ui/Card'
import { ListStatus } from '../../components/ui/ListStatus'
import { formatDate, formatNumber } from '../../utils/format'
import { useRoadmapExamsQuery } from './roadmaps.queries'

/** The stored curricula the plans are computed from, for review. */
export function ExamCurriculumList() {
  const { data: exams = [], isPending, isError, error } = useRoadmapExamsQuery()

  return (
    <ListStatus
      isPending={isPending}
      isError={isError}
      error={error}
      isEmpty={exams.length === 0}
      loadingLabel="Sınavlar yükleniyor…"
      emptyTitle="Kayıtlı sınav müfredatı yok"
      emptyDescription="Sunucuda ExamCurriculumSeeder çalıştırılınca sınavlar ve konuları burada görünür."
    >
      <div className="space-y-3">
        {exams.map((exam) => (
          <Card key={exam.id}>
            <details className="group">
              <summary className="flex cursor-pointer flex-wrap items-center gap-x-6 gap-y-1 px-5 py-4 text-sm">
                <span className="min-w-48 flex-1 font-semibold text-slate-900">{exam.name}</span>
                <span className="text-slate-500">
                  {exam.question_count} soru · {exam.duration_minutes} dk
                </span>
                <span className="text-slate-500">{exam.topics_count} konu</span>
                <span className="text-slate-500">{Math.round(exam.total_minutes / 60)} saat</span>
                <span className="font-medium text-slate-900">{formatNumber(exam.roadmaps_count)} yol haritası</span>
              </summary>

              <div className="space-y-4 border-t border-slate-100 px-5 py-4 text-sm">
                <p className="text-slate-500">
                  {exam.dates.length > 0
                    ? `ÖSYM tarihleri: ${exam.dates.map((date) => `${formatDate(date.date)} (${date.label})`).join(', ')}`
                    : 'ÖSYM henüz yeni tarih açıklamadı.'}
                  {exam.source_url ? (
                    <a href={exam.source_url} target="_blank" rel="noreferrer" className="ml-2 font-medium text-brand-700 hover:underline">
                      Resmi kılavuz
                    </a>
                  ) : null}
                </p>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {exam.sections.map((section) => (
                    <div key={section.name}>
                      <h3 className="font-semibold text-slate-900">
                        {section.name} <span className="font-normal text-slate-500">{section.question_count} soru</span>
                      </h3>
                      <ol className="mt-1 space-y-0.5 text-slate-600">
                        {section.topics.map((topic) => (
                          <li key={topic.id} className="flex justify-between gap-3">
                            <span>{topic.name}</span>
                            <span className="shrink-0 tabular-nums text-slate-400">{topic.minutes / 60} sa</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  ))}
                </div>
              </div>
            </details>
          </Card>
        ))}
      </div>
    </ListStatus>
  )
}
