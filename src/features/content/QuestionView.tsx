import { Badge } from '../../components/ui/Badge'
import { QuestionText } from '../../components/ui/QuestionText'
import type { PanelQuestionFields } from '../../types/panel'
import { cn } from '../../utils/cn'
import {
  examDifficultyLabels,
  labelFor,
  questionOriginLabels,
  questionOriginTones,
} from '../../utils/labels'

/**
 * One question with its options. The correct option is highlighted; when the
 * student's answer is known, a wrong choice is marked too.
 */
export function QuestionView({
  question,
  answeredChoiceId,
  showNumber = true,
}: {
  question: PanelQuestionFields
  answeredChoiceId?: string | null
  showNumber?: boolean
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5">
        {showNumber ? (
          <span className="text-sm font-semibold text-slate-900">Soru {question.question_number}</span>
        ) : null}
        {question.origin ? (
          <Badge tone={questionOriginTones[question.origin]}>
            {labelFor(questionOriginLabels, question.origin)}
          </Badge>
        ) : null}
        {question.difficulty ? (
          <Badge>{labelFor(examDifficultyLabels, question.difficulty)}</Badge>
        ) : null}
        {question.subject_name ? <Badge>{question.subject_name}</Badge> : null}
        {question.topic_name ? <Badge>{question.topic_name}</Badge> : null}
        <span className="ml-auto text-xs text-slate-400">{question.points} puan</span>
      </div>

      <QuestionText className="text-sm text-slate-800" content={question.content} />

      <ul className="space-y-1.5">
        {question.options.map((option) => {
          const isCorrect = option.id === question.answer_key
          const isChosen = answeredChoiceId !== undefined && option.id === answeredChoiceId
          const isWrongChoice = isChosen && !isCorrect

          return (
            <li
              key={option.id}
              className={cn(
                'flex items-start gap-2 rounded-lg px-3 py-2 text-sm ring-1 ring-inset',
                isCorrect && 'bg-emerald-50 text-emerald-900 ring-emerald-200',
                isWrongChoice && 'bg-rose-50 text-rose-900 ring-rose-200',
                !isCorrect && !isWrongChoice && 'text-slate-700 ring-slate-200',
              )}
            >
              <span className="font-semibold">{option.id})</span>
              <QuestionText className="flex-1" content={option.text} />
              {isCorrect ? <span className="text-xs font-medium">Doğru cevap</span> : null}
              {isChosen ? (
                <span className="text-xs font-medium">{isCorrect ? '· Öğrencinin cevabı' : 'Öğrencinin cevabı'}</span>
              ) : null}
            </li>
          )
        })}
      </ul>

      {answeredChoiceId === null ? (
        <p className="text-xs text-slate-500">Öğrenci bu soruyu boş bıraktı.</p>
      ) : null}

      {question.explanation ? (
        <div className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
          <span className="font-medium text-slate-700">Açıklama</span>
          <QuestionText content={question.explanation} />
        </div>
      ) : null}
    </div>
  )
}
