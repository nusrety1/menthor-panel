import { useMemo, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FilterBar, FilterSelect } from '../../components/ui/FilterBar'
import { ListStatus } from '../../components/ui/ListStatus'
import { Pagination } from '../../components/ui/Pagination'
import { SearchInput } from '../../components/ui/SearchInput'
import { useUrlFilters } from '../../hooks/useUrlFilters'
import { formatNumber } from '../../utils/format'
import {
  examDifficultyLabels,
  optionsOf,
  ownerTypeLabels,
  questionOriginLabels,
} from '../../utils/labels'
import { useSubjectOptions } from '../organizations/organizations.queries'
import { useQuestionsQuery } from './content.queries'
import { ExamDetailModal } from './ExamDetailModal'
import { OwnerLink } from './OwnerLink'
import { QuestionView } from './QuestionView'

const FILTER_KEYS = ['origin', 'owner_type', 'subject_id', 'difficulty', 'exam_id'] as const

const { mixed: _mixed, ...questionDifficultyLabels } = examDifficultyLabels

export function QuestionListPage() {
  const filters = useUrlFilters(FILTER_KEYS)
  const { values } = filters
  const [openExamId, setOpenExamId] = useState<number | null>(null)

  const params = useMemo(
    () => ({ page: filters.page, per_page: filters.perPage, search: filters.search, ...values }),
    [filters.page, filters.perPage, filters.search, values],
  )

  const { data, isPending, isError, error, isFetching } = useQuestionsQuery(params)
  const { data: subjects = [] } = useSubjectOptions()

  const questions = data?.data ?? []
  const paginate = data?.meta?.paginate

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          {paginate
            ? `${formatNumber(paginate.total)} soru bulundu.`
            : 'Yapay zekanın ürettiği ve eğitimcilerin yazdığı tüm sorular.'}
        </p>
        {isFetching && !isPending ? <span className="text-xs text-slate-400">Güncelleniyor…</span> : null}
      </div>

      <FilterBar
        hasFilters={filters.hasFilters}
        onClear={filters.clear}
        perPage={filters.perPage}
        onPerPageChange={(value) => filters.setParam('per_page', value)}
      >
        <SearchInput
          id="question-search"
          placeholder="Soru metni veya konu ara"
          value={filters.searchInput}
          onChange={filters.setSearchInput}
        />
        <FilterSelect
          id="origin-filter"
          label="Yazan"
          allLabel="Yapay zeka + eğitimci"
          value={values.origin}
          onChange={(value) => filters.setParam('origin', value)}
          options={optionsOf(questionOriginLabels)}
        />
        <FilterSelect
          id="owner-filter"
          label="Sınav sahibi"
          allLabel="Tüm sınav sahipleri"
          value={values.owner_type}
          onChange={(value) => filters.setParam('owner_type', value)}
          options={optionsOf(ownerTypeLabels)}
        />
        <FilterSelect
          id="subject-filter"
          label="Ders"
          allLabel="Tüm dersler"
          value={values.subject_id}
          onChange={(value) => filters.setParam('subject_id', value)}
          options={subjects.map((subject) => ({ value: subject.id, label: subject.name }))}
        />
        <FilterSelect
          id="difficulty-filter"
          label="Zorluk"
          allLabel="Tüm zorluklar"
          value={values.difficulty}
          onChange={(value) => filters.setParam('difficulty', value)}
          options={optionsOf(questionDifficultyLabels)}
        />
        {values.exam_id ? (
          <Button variant="secondary" size="sm" onClick={() => filters.setParam('exam_id', '')}>
            Sınav #{values.exam_id} filtresini kaldır
          </Button>
        ) : null}
      </FilterBar>

      <ListStatus
        isPending={isPending}
        isError={isError}
        error={error}
        isEmpty={questions.length === 0}
        loadingLabel="Sorular yükleniyor…"
        emptyTitle="Soru bulunamadı"
        emptyDescription={filters.hasFilters ? 'Filtrelere uyan soru yok.' : 'Henüz soru yok.'}
      >
        <div className="space-y-3">
          {questions.map((question) => (
            <Card key={question.id} className="p-4">
              <QuestionView question={question} showNumber={false} />
              {question.exam ? (
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-3 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-slate-400">Sınav · Soru {question.question_number}</p>
                    <button
                      type="button"
                      onClick={() => setOpenExamId(question.exam?.id ?? null)}
                      className="text-left font-medium text-slate-800 hover:text-brand-700"
                    >
                      {question.exam.title}
                    </button>
                  </div>
                  <OwnerLink owner={question.exam.owner} />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => filters.setParam('exam_id', String(question.exam?.id))}
                  >
                    Bu sınavın soruları
                  </Button>
                </div>
              ) : null}
            </Card>
          ))}
        </div>
        {paginate ? (
          <Card className="mt-3">
            <Pagination meta={paginate} onPageChange={filters.setPage} />
          </Card>
        ) : null}
      </ListStatus>

      {openExamId !== null ? (
        <ExamDetailModal examId={openExamId} onClose={() => setOpenExamId(null)} />
      ) : null}
    </div>
  )
}
