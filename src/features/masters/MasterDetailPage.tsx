import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Alert } from '../../components/ui/Alert'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { FilterSelect } from '../../components/ui/FilterBar'
import { ListStatus } from '../../components/ui/ListStatus'
import { Pagination } from '../../components/ui/Pagination'
import { SearchInput } from '../../components/ui/SearchInput'
import { Spinner } from '../../components/ui/Spinner'
import { StatCard } from '../../components/ui/StatCard'
import { Tabs } from '../../components/ui/Tabs'
import { ArrowLeftIcon } from '../../components/ui/icons'
import { useAuth } from '../auth/useAuth'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { getErrorStatus, normalizeApiError } from '../../lib/api'
import { formatDate, formatNumber, formatText } from '../../utils/format'
import {
  examSourceLabels,
  examStatusLabels,
  labelFor,
  masterGenderLabels,
  optionsOf,
  userStatusLabels,
  userStatusTones,
} from '../../utils/labels'
import { ExamDetailModal } from '../content/ExamDetailModal'
import { ExamTable } from '../content/ExamTable'
import { PaperTable } from '../content/PaperTable'
import { PaperViewerModal } from '../content/PaperViewerModal'
import { downloadMasterCertificate } from './masters.api'
import { useMasterDetailQuery, useMasterExamsQuery, useMasterPapersQuery } from './masters.queries'
import { MasterFormModal } from './MasterFormModal'
import { MasterRosterTab } from './MasterRosterTab'

type MasterTab = 'exams' | 'students' | 'papers'

function BackLink() {
  return (
    <Link to="/masters" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
      <ArrowLeftIcon />
      Eğitimci listesi
    </Link>
  )
}

export function MasterDetailPage() {
  const { masterId } = useParams<{ masterId: string }>()
  const parsedId = Number(masterId)
  const isValidId = Number.isInteger(parsedId) && parsedId > 0
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = (['exams', 'students', 'papers'].includes(searchParams.get('tab') ?? '')
    ? searchParams.get('tab')
    : 'exams') as MasterTab

  const { data: master, isPending, isError, error } = useMasterDetailQuery(isValidId ? parsedId : null)
  const { isSuperAdmin } = useAuth()
  const [isEditOpen, setEditOpen] = useState(false)
  const [openExamId, setOpenExamId] = useState<number | null>(null)
  const [openPaperId, setOpenPaperId] = useState<number | null>(null)
  const [certificateError, setCertificateError] = useState<string | null>(null)

  if (!isValidId) {
    return (
      <div className="space-y-5">
        <BackLink />
        <Alert>Geçersiz eğitimci kaydı.</Alert>
      </div>
    )
  }

  if (isPending) {
    return (
      <div className="space-y-5">
        <BackLink />
        <Card>
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
            <Spinner className="size-5 text-brand-600" />
            Eğitimci bilgileri yükleniyor…
          </div>
        </Card>
      </div>
    )
  }

  if (isError || !master) {
    return (
      <div className="space-y-5">
        <BackLink />
        <Alert>{getErrorStatus(error) === 404 ? 'Eğitimci bulunamadı.' : normalizeApiError(error).message}</Alert>
      </div>
    )
  }

  const { stats } = master

  const downloadCertificate = async () => {
    setCertificateError(null)

    try {
      await downloadMasterCertificate(master.id)
    } catch (downloadError) {
      setCertificateError(
        getErrorStatus(downloadError) === 404 ? 'Diploma belgesi bulunamadı.' : normalizeApiError(downloadError).message,
      )
    }
  }

  return (
    <div className="space-y-5">
      <BackLink />

      <Card className="p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          {master.profile_photo_url ? (
            <img src={master.profile_photo_url} alt="" className="size-14 shrink-0 rounded-full object-cover" />
          ) : (
            <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-lg font-semibold text-emerald-700">
              {master.name.charAt(0).toUpperCase()}
            </span>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-slate-900">{master.name}</h2>
              <Badge tone={userStatusTones[master.status]}>{labelFor(userStatusLabels, master.status)}</Badge>
              {master.email_verified_at ? null : <Badge tone="warning">E-posta doğrulanmadı</Badge>}
              <Badge tone={master.organization ? 'brand' : 'neutral'}>{master.organization?.name ?? 'Bağımsız'}</Badge>
            </div>
            <p className="mt-0.5 text-sm text-slate-500">
              {master.email}
              {master.phone ? ` · ${master.phone}` : ''}
            </p>

            <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4">
              <Info label="Mezun olduğu okul" value={master.graduated_school} />
              <Info label="Deneyim" value={master.experience_years === null ? null : `${master.experience_years} yıl`} />
              <Info label="Yaş / Cinsiyet" value={[master.age, labelFor(masterGenderLabels, master.gender, '')].filter(Boolean).join(' · ') || null} />
              <Info label="Kayıt tarihi" value={formatDate(master.created_at)} />
            </dl>

            {(master.subjects ?? []).length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-1">
                {(master.subjects ?? []).map((subject) => (
                  <Badge key={subject.id}>{subject.name}</Badge>
                ))}
              </div>
            ) : null}

            {master.bio ? <p className="mt-3 text-sm whitespace-pre-line text-slate-600">{master.bio}</p> : null}
            {certificateError ? <Alert className="mt-3">{certificateError}</Alert> : null}
          </div>

          <div className="flex shrink-0 gap-2 sm:flex-col">
            {isSuperAdmin ? (
              <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>
                Düzenle
              </Button>
            ) : null}
            {master.graduation_certificate_uploaded ? (
              <Button variant="secondary" size="sm" onClick={downloadCertificate}>
                Diplomayı indir
              </Button>
            ) : (
              <Badge tone="warning">Diploma yüklenmemiş</Badge>
            )}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Sınav" value={formatNumber(stats.exams)} hint={`${formatNumber(stats.ai_exams)} AI · ${formatNumber(stats.manual_exams)} elle`} />
        <StatCard label="Soru" value={formatNumber(stats.questions)} hint={`${formatNumber(stats.ai_questions)} AI · ${formatNumber(stats.educator_questions)} eğitimci`} />
        <StatCard label="Öğrenci" value={formatNumber(stats.students)} hint={`${formatNumber(stats.linked_students)} hesaba bağlı`} />
        <StatCard label="Sınav kağıdı" value={formatNumber(stats.papers)} hint={`${formatNumber(stats.graded_papers)} notlandırılmış`} />
        <StatCard label="Kurum" value={master.organization?.name ?? '—'} />
      </div>

      <Card>
        <Tabs
          className="px-3"
          value={tab}
          onChange={(next) => setSearchParams({ tab: next }, { replace: true })}
          items={[
            { value: 'exams', label: 'Sınavlar', count: stats.exams },
            { value: 'students', label: 'Öğrenciler', count: stats.students },
            { value: 'papers', label: 'Sınav kağıtları', count: stats.papers },
          ]}
        />

        {tab === 'exams' ? <MasterExamsTab masterId={master.id} onOpen={setOpenExamId} /> : null}
        {tab === 'students' ? (
          <MasterRosterTab
            masterId={master.id}
            masterName={master.name}
            masterOrganization={master.organization ?? null}
            onOpenPaper={setOpenPaperId}
          />
        ) : null}
        {tab === 'papers' ? <MasterPapersTab masterId={master.id} onOpen={setOpenPaperId} /> : null}
      </Card>

      {isEditOpen ? <MasterFormModal master={master} onClose={() => setEditOpen(false)} /> : null}
      {openExamId !== null ? <ExamDetailModal examId={openExamId} onClose={() => setOpenExamId(null)} /> : null}
      {openPaperId !== null ? <PaperViewerModal paperId={openPaperId} onClose={() => setOpenPaperId(null)} /> : null}
    </div>
  )
}

function Info({ label, value }: { label: string; value: string | number | null | undefined }) {
  return (
    <div>
      <dt className="text-xs text-slate-400">{label}</dt>
      <dd className="text-slate-800">{formatText(value)}</dd>
    </div>
  )
}

function MasterExamsTab({ masterId, onOpen }: { masterId: number; onOpen: (examId: number) => void }) {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [source, setSource] = useState('')
  const [status, setStatus] = useState('')
  const debounced = useDebouncedValue(search, 300)
  const { data, isPending, isError, error } = useMasterExamsQuery(masterId, {
    page,
    per_page: 15,
    search: debounced,
    source,
    status,
  })
  const exams = data?.data ?? []

  return (
    <>
      <CardHeader
        title="Sınavlar"
        description="Eğitimcinin yapay zekayla ürettiği ve elle hazırladığı sınavlar."
        action={
          <div className="flex flex-col gap-2 sm:flex-row">
            <SearchInput id="master-exam-search" className="sm:w-52" placeholder="Başlık ara" value={search} onChange={(value) => { setSearch(value); setPage(1) }} />
            <FilterSelect id="master-exam-source" label="Kaynak" allLabel="Tüm kaynaklar" value={source} onChange={(value) => { setSource(value); setPage(1) }} options={optionsOf(examSourceLabels)} />
            <FilterSelect id="master-exam-status" label="Durum" allLabel="Tüm durumlar" value={status} onChange={(value) => { setStatus(value); setPage(1) }} options={optionsOf(examStatusLabels)} />
          </div>
        }
      />
      <ListStatus isPending={isPending} isError={isError} error={error} isEmpty={exams.length === 0} loadingLabel="Sınavlar yükleniyor…" emptyTitle="Sınav yok" emptyDescription="Bu eğitimci henüz sınav oluşturmamış.">
        <ExamTable exams={exams} onOpen={onOpen} showOwner={false} />
        {data?.meta?.paginate ? <Pagination meta={data.meta.paginate} onPageChange={setPage} /> : null}
      </ListStatus>
    </>
  )
}

function MasterPapersTab({ masterId, onOpen }: { masterId: number; onOpen: (paperId: number) => void }) {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const debounced = useDebouncedValue(search, 300)
  const { data, isPending, isError, error } = useMasterPapersQuery(masterId, { page, per_page: 15, search: debounced })
  const papers = data?.data ?? []

  return (
    <>
      <CardHeader
        title="Sınav kağıtları"
        description="Eğitimcinin taradığı ve notlandırdığı kağıtlar."
        action={<SearchInput id="master-paper-search" className="sm:w-64" placeholder="Öğrenci, numara veya sınav ara" value={search} onChange={(value) => { setSearch(value); setPage(1) }} />}
      />
      <ListStatus isPending={isPending} isError={isError} error={error} isEmpty={papers.length === 0} loadingLabel="Kağıtlar yükleniyor…" emptyTitle="Sınav kağıdı yok" emptyDescription="Bu eğitimci henüz kağıt yüklememiş.">
        <PaperTable papers={papers} onOpen={onOpen} />
        {data?.meta?.paginate ? <Pagination meta={data.meta.paginate} onPageChange={setPage} /> : null}
      </ListStatus>
    </>
  )
}
