import { useState, type FormEvent } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { ListStatus } from '../../components/ui/ListStatus'
import { Modal } from '../../components/ui/Modal'
import { SearchInput } from '../../components/ui/SearchInput'
import { Select } from '../../components/ui/Select'
import { TableWrapper, Td, Th } from '../../components/ui/Table'
import { Textarea } from '../../components/ui/Textarea'
import { PlusIcon } from '../../components/ui/icons'
import { normalizeApiError } from '../../lib/api'
import type { ContentLanguage, PanelSubjectAdmin, PanelTopic } from '../../types/panel'
import { useSaveSubjectMutation, useSaveTopicMutation, useSubjectCatalogQuery, useTopicsQuery } from './subjects.queries'

const languageLabels: Record<ContentLanguage, string> = {
  tr: 'Türkçe',
  ar: 'Arapça (Türkçe anlatım, Arapça örnekler)',
}

const grades = Array.from({ length: 8 }, (_, index) => ({ value: `grade_${index + 5}`, label: `${index + 5}. sınıf` }))

const normalize = (value: string) => value.toLocaleLowerCase('tr')

type FieldErrors = Record<string, string>

const fieldErrorsOf = (error: unknown): FieldErrors =>
  Object.fromEntries(Object.entries(normalizeApiError(error).fieldErrors).map(([key, value]) => [key, value[0]]))

/**
 * The main subjects table (global administrator). What is added here is what
 * independent students study and what the AI is asked about: the name and the
 * scope note go into the prompts, the content language sets how the AI
 * writes, and the topics are what students pick.
 */
export function SubjectCatalogManager() {
  const { data: subjects = [], isPending, isError, error } = useSubjectCatalogQuery()
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<PanelSubjectAdmin | 'new' | null>(null)
  const [topicsOf, setTopicsOf] = useState<PanelSubjectAdmin | null>(null)

  const visible = subjects.filter((subject) => normalize(subject.name).includes(normalize(search.trim())))

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-slate-500">
          Ana ders listesi tüm kurumların ve bağımsız öğrencilerin kullandığı derslerdir. Yapay zeka sınav ve ders anlatımında dersin
          adını, kapsam notunu ve içerik dilini kullanır; öğrenciler konular üzerinden çalışır.
        </p>
        <Button leftIcon={<PlusIcon />} onClick={() => setEditing('new')}>
          Yeni ders
        </Button>
      </div>

      <SearchInput id="subject-catalog-search" placeholder="Ders ara" value={search} onChange={setSearch} />

      <Card>
        <ListStatus
          isPending={isPending}
          isError={isError}
          error={error}
          isEmpty={visible.length === 0}
          loadingLabel="Dersler yükleniyor…"
          emptyTitle="Ders bulunamadı"
          emptyDescription="Aramaya uyan ders yok."
        >
          <TableWrapper>
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <Th>Ders</Th>
                  <Th>Yapay zeka kapsamı</Th>
                  <Th>Dil</Th>
                  <Th className="text-right">Konu</Th>
                  <Th className="text-right">Kurum</Th>
                  <Th>Durum</Th>
                  <Th />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((subject) => {
                  const activeTopics = subject.active_topics_count ?? 0

                  return (
                    <tr key={subject.id} className="hover:bg-slate-50">
                      <Td>
                        <p className="font-medium text-slate-900">{subject.name}</p>
                        <p className="text-xs text-slate-500">{subject.slug}</p>
                      </Td>
                      <Td>
                        {subject.description ? (
                          <p className="line-clamp-2 max-w-sm text-xs text-slate-600">{subject.description}</p>
                        ) : (
                          <span className="text-xs text-amber-700">Kapsam notu yok</span>
                        )}
                      </Td>
                      <Td className="whitespace-nowrap">{subject.language === 'ar' ? 'Arapça' : 'Türkçe'}</Td>
                      <Td className="text-right whitespace-nowrap tabular-nums">
                        {activeTopics === 0 ? (
                          <Badge tone="warning">Konu yok</Badge>
                        ) : (
                          `${activeTopics}${subject.topics_count && subject.topics_count > activeTopics ? ` / ${subject.topics_count}` : ''}`
                        )}
                      </Td>
                      <Td className="text-right tabular-nums">{subject.organizations_count ?? 0}</Td>
                      <Td>{subject.is_active ? <Badge tone="success">Aktif</Badge> : <Badge>Pasif</Badge>}</Td>
                      <Td className="text-right whitespace-nowrap">
                        <Button variant="ghost" size="sm" onClick={() => setTopicsOf(subject)}>
                          Konular
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setEditing(subject)}>
                          Düzenle
                        </Button>
                      </Td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </TableWrapper>
        </ListStatus>
      </Card>

      {editing !== null ? (
        <SubjectFormModal
          subject={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onCreated={(subject) => {
            setEditing(null)
            setTopicsOf(subject)
          }}
        />
      ) : null}
      {topicsOf ? <TopicsModal subject={topicsOf} onClose={() => setTopicsOf(null)} /> : null}
    </div>
  )
}

function SubjectFormModal({
  subject,
  onClose,
  onCreated,
}: {
  subject: PanelSubjectAdmin | null
  onClose: () => void
  onCreated: (subject: PanelSubjectAdmin) => void
}) {
  const mutation = useSaveSubjectMutation()
  const [name, setName] = useState(subject?.name ?? '')
  const [description, setDescription] = useState(subject?.description ?? '')
  const [language, setLanguage] = useState<ContentLanguage>(subject?.language ?? 'tr')
  const [levels, setLevels] = useState<string[]>(subject?.education_levels ?? grades.map((grade) => grade.value))
  const [icon, setIcon] = useState(subject?.icon ?? '')
  const [sortOrder, setSortOrder] = useState(subject ? String(subject.sort_order) : '')
  const [isActive, setActive] = useState(subject?.is_active ?? true)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)

    if (name.trim().length < 2) {
      setErrors({ name: 'Ders adı en az 2 karakter olmalıdır.' })
      return
    }

    try {
      const saved = await mutation.mutateAsync({
        subjectId: subject?.id ?? null,
        payload: {
          name: name.trim(),
          description: description.trim() === '' ? null : description.trim(),
          language,
          education_levels: grades.filter((grade) => levels.includes(grade.value)).map((grade) => grade.value),
          icon: icon.trim() === '' ? null : icon.trim(),
          ...(sortOrder.trim() === '' ? {} : { sort_order: Number(sortOrder) }),
          is_active: isActive,
        },
      })

      // Yeni ders konusuz kullanılamaz: doğrudan konu ekleme ekranı açılır.
      if (subject === null) onCreated(saved)
      else onClose()
    } catch (error) {
      setFormError(normalizeApiError(error).message)
      setErrors(fieldErrorsOf(error))
    }
  }

  return (
    <Modal onClose={onClose} title={subject ? 'Dersi düzenle' : 'Yeni ders'} description={subject?.slug} size="lg">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError ? <Alert>{formError}</Alert> : null}
        <Input
          id="subject-name"
          label="Ders adı"
          placeholder="Örn. Eğitim Bilimleri"
          maxLength={100}
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={errors.name}
        />
        <div>
          <Textarea
            id="subject-description"
            label="Yapay zeka için kapsam notu"
            rows={4}
            maxLength={2000}
            placeholder="Örn. KPSS Eğitim Bilimleri: gelişim ve öğrenme psikolojisi, öğretim yöntemleri, ölçme ve değerlendirme. ÖSYM soru tarzında."
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            error={errors.description}
          />
          <p className="mt-1.5 text-xs text-slate-500">
            Sınav üretiminde ve ders anlatımında yapay zekaya “bu dersin kapsamı” olarak verilir. Hangi sınav/seviye için olduğunu ve
            kapsamı kısaca yazın; boş bırakılırsa yalnızca ders adı kullanılır.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Select
              id="subject-language"
              label="İçerik dili"
              value={language}
              onChange={(event) => setLanguage(event.target.value as ContentLanguage)}
              error={errors.language}
            >
              {(Object.keys(languageLabels) as ContentLanguage[]).map((value) => (
                <option key={value} value={value}>
                  {languageLabels[value]}
                </option>
              ))}
            </Select>
          </div>
          <Input
            id="subject-order"
            type="number"
            min={0}
            label="Sıra"
            placeholder="Sona eklenir"
            value={sortOrder}
            onChange={(event) => setSortOrder(event.target.value)}
            error={errors.sort_order}
          />
        </div>
        <fieldset>
          <legend className="text-sm font-medium text-slate-700">Okulda okutulduğu sınıflar</legend>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {grades.map((grade) => (
              <label key={grade.value} className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={levels.includes(grade.value)}
                  onChange={(event) =>
                    setLevels((current) => (event.target.checked ? [...current, grade.value] : current.filter((value) => value !== grade.value)))
                  }
                />
                {grade.label}
              </label>
            ))}
          </div>
          {errors.education_levels ? <p className="mt-1.5 text-xs text-red-600">{errors.education_levels}</p> : null}
          <p className="mt-1.5 text-xs text-slate-500">
            MenthorQ, öğrenciye sınav oluştururken yalnızca sınıfının derslerini gösterir. YKS, LGS, KPSS gibi sınavlara hazırlananların
            dersleri sınavın kendi planından gelir. Yalnızca resmi sınavlarda olan dersler için hiçbirini işaretlemeyin.
          </p>
        </fieldset>
        <Input
          id="subject-icon"
          label="Simge (isteğe bağlı)"
          placeholder="Örn. book, calculator, globe"
          maxLength={50}
          value={icon}
          onChange={(event) => setIcon(event.target.value)}
          error={errors.icon}
        />
        <label className="flex items-start gap-2 text-sm text-slate-700">
          <input type="checkbox" className="mt-0.5" checked={isActive} onChange={(event) => setActive(event.target.checked)} />
          <span>
            Aktif
            <span className="block text-xs text-slate-500">
              Pasif ders öğrencilere ve kurum seçimlerine çıkmaz; geçmiş sınav ve kayıtlarda adı görünmeye devam eder.
            </span>
          </span>
        </label>
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose} disabled={mutation.isPending}>
            Vazgeç
          </Button>
          <Button type="submit" isLoading={mutation.isPending}>
            {subject ? 'Kaydet' : 'Dersi ekle'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

/** A subject's topics: what students pick to study and what exams focus on. */
function TopicsModal({ subject, onClose }: { subject: PanelSubjectAdmin; onClose: () => void }) {
  const { data: topics = [], isPending, isError, error } = useTopicsQuery(subject.id)
  const mutation = useSaveTopicMutation()
  const [newName, setNewName] = useState('')
  const [newError, setNewError] = useState<string | null>(null)
  const [editing, setEditing] = useState<PanelTopic | null>(null)

  const addTopic = async (event: FormEvent) => {
    event.preventDefault()
    setNewError(null)

    if (newName.trim().length < 2) {
      setNewError('Konu adı en az 2 karakter olmalıdır.')
      return
    }

    try {
      await mutation.mutateAsync({ subjectId: subject.id, topicId: null, payload: { name: newName.trim(), description: null, is_active: true } })
      setNewName('')
    } catch (caught) {
      setNewError(fieldErrorsOf(caught).name ?? normalizeApiError(caught).message)
    }
  }

  const toggleActive = (topic: PanelTopic) =>
    mutation.mutate({
      subjectId: subject.id,
      topicId: topic.id,
      payload: { name: topic.name, description: topic.description, is_active: !topic.is_active },
    })

  if (editing) {
    return <TopicFormModal subjectId={subject.id} topic={editing} onClose={() => setEditing(null)} />
  }

  return (
    <Modal onClose={onClose} title={`${subject.name} · konular`} description="Öğrenciler çalışmak için konu seçer; sınavlar konulara odaklanır." size="lg">
      <div className="space-y-4">
        <form onSubmit={addTopic} noValidate className="flex items-start gap-2">
          <div className="flex-1">
            <Input
              id="new-topic"
              aria-label="Yeni konu adı"
              placeholder="Yeni konu adı, örn. Öğrenme Psikolojisi"
              maxLength={150}
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              error={newError ?? undefined}
            />
          </div>
          <Button type="submit" leftIcon={<PlusIcon />} isLoading={mutation.isPending}>
            Ekle
          </Button>
        </form>

        {isError ? <Alert>{normalizeApiError(error).message}</Alert> : null}
        {isPending ? <p className="text-sm text-slate-500">Konular yükleniyor…</p> : null}
        {!isPending && topics.length === 0 ? (
          <Alert tone="info">Bu dersin henüz konusu yok. Öğrenciler konusuz bir dersle çalışamaz; en az bir konu ekleyin.</Alert>
        ) : null}

        <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto rounded-lg ring-1 ring-slate-200">
          {topics.map((topic) => (
            <li key={topic.id} className="flex items-center gap-3 px-3 py-2">
              <span className="w-8 shrink-0 text-right text-xs text-slate-400 tabular-nums">{topic.sort_order}</span>
              <span className="min-w-0 flex-1">
                <span className={topic.is_active ? 'block text-sm text-slate-900' : 'block text-sm text-slate-400 line-through'}>
                  {topic.name}
                </span>
                {topic.description ? <span className="block truncate text-xs text-slate-500">{topic.description}</span> : null}
              </span>
              <Button variant="ghost" size="sm" onClick={() => toggleActive(topic)} disabled={mutation.isPending}>
                {topic.is_active ? 'Pasifleştir' : 'Aktifleştir'}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setEditing(topic)}>
                Düzenle
              </Button>
            </li>
          ))}
        </ul>

        <div className="flex justify-end">
          <Button variant="secondary" onClick={onClose}>
            Kapat
          </Button>
        </div>
      </div>
    </Modal>
  )
}

function TopicFormModal({ subjectId, topic, onClose }: { subjectId: number; topic: PanelTopic; onClose: () => void }) {
  const mutation = useSaveTopicMutation()
  const [name, setName] = useState(topic.name)
  const [description, setDescription] = useState(topic.description ?? '')
  const [sortOrder, setSortOrder] = useState(String(topic.sort_order))
  const [isActive, setActive] = useState(topic.is_active)
  const [errors, setErrors] = useState<FieldErrors>({})

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()

    try {
      await mutation.mutateAsync({
        subjectId,
        topicId: topic.id,
        payload: {
          name: name.trim(),
          description: description.trim() === '' ? null : description.trim(),
          ...(sortOrder.trim() === '' ? {} : { sort_order: Number(sortOrder) }),
          is_active: isActive,
        },
      })
      onClose()
    } catch (error) {
      setErrors(fieldErrorsOf(error))
    }
  }

  return (
    <Modal onClose={onClose} title="Konuyu düzenle" description={topic.slug}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <Input id="topic-name" label="Konu adı" maxLength={150} value={name} onChange={(event) => setName(event.target.value)} error={errors.name} />
        <Textarea
          id="topic-description"
          label="Açıklama (isteğe bağlı)"
          rows={3}
          maxLength={2000}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          error={errors.description}
        />
        <div className="grid grid-cols-2 gap-4">
          <Input id="topic-order" type="number" min={0} label="Sıra" value={sortOrder} onChange={(event) => setSortOrder(event.target.value)} />
          <label className="mt-7 flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={isActive} onChange={(event) => setActive(event.target.checked)} />
            Aktif
          </label>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={mutation.isPending}>
            Vazgeç
          </Button>
          <Button type="submit" isLoading={mutation.isPending}>
            Kaydet
          </Button>
        </div>
      </form>
    </Modal>
  )
}
