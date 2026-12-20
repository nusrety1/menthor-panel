import { Card, CardHeader } from '../../components/ui/Card'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { Spinner } from '../../components/ui/Spinner'
import { StatCard } from '../../components/ui/StatCard'
import { Link } from 'react-router-dom'
import {
  AcademicCapIcon,
  BuildingIcon,
  DocumentIcon,
  QuestionIcon,
  ChartBarIcon,
  ClockIcon,
  LayersIcon,
  UsersIcon,
} from '../../components/ui/icons'
import type { PanelDashboardStats } from '../../types/panel'
import { formatNumber } from '../../utils/format'
import { useDashboardQuery } from './dashboard.queries'

function formatMetric(value: number | undefined): string {
  return value === undefined ? '—' : formatNumber(value)
}

function percentage(part: number, total: number): number {
  return total > 0 ? (part / total) * 100 : 0
}

function UserStatusRow({
  label,
  value,
  total,
  tone,
}: {
  label: string
  value: number
  total: number
  tone: 'brand' | 'success' | 'warning' | 'danger'
}) {
  const share = percentage(value, total)

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm text-slate-600">{label}</span>
        <span className="text-sm text-slate-500 tabular-nums">
          <span className="font-semibold text-slate-900">{formatNumber(value)}</span>
          {' · '}
          %{Math.round(share)}
        </span>
      </div>
      <ProgressBar value={share} tone={tone} className="mt-2" />
    </div>
  )
}

export function DashboardPage() {
  const { data, isPending } = useDashboardQuery()

  const stats: PanelDashboardStats | null = data ?? null

  if (isPending) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-sm text-slate-500">
        <Spinner className="size-5 text-brand-600" />
        Panel verileri yükleniyor…
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-slate-500">
        Sistemdeki kullanıcı ve öğrenme aktivitesine genel bakış.
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Toplam Kullanıcı"
          value={formatMetric(stats?.users.total)}
          hint={
            stats ? `Son 7 günde +${formatNumber(stats.users.new_last_7_days)}` : undefined
          }
          icon={<UsersIcon className="size-5" />}
          tone="brand"
        />
        <StatCard
          label="Toplam Oturum"
          value={formatMetric(stats?.conversations.total)}
          hint={
            stats ? `Son 7 günde +${formatNumber(stats.conversations.last_7_days)}` : undefined
          }
          icon={<ClockIcon className="size-5" />}
          tone="success"
        />
        <StatCard
          label="Toplam Değerlendirme"
          value={formatMetric(stats?.evaluations.total)}
          icon={<ChartBarIcon className="size-5" />}
          tone="warning"
        />
        <StatCard
          label="Değerlendirilen Konu"
          value={formatMetric(stats?.topics_evaluated)}
          icon={<LayersIcon className="size-5" />}
          tone="neutral"
        />
      </div>

      {stats?.masters ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Link to="/masters">
            <StatCard
              label="Eğitimci"
              value={formatNumber(stats.masters.total)}
              hint={`${formatNumber(stats.masters.active)} aktif · son 7 günde +${formatNumber(stats.masters.new_last_7_days)}`}
              icon={<AcademicCapIcon className="size-5" />}
              tone="success"
            />
          </Link>
          <Link to="/exams">
            <StatCard
              label="Sınav"
              value={formatNumber(stats.exams.total)}
              hint={`${formatNumber(stats.exams.by_masters)} eğitimci · ${formatNumber(stats.exams.by_users)} öğrenci`}
              icon={<DocumentIcon className="size-5" />}
              tone="brand"
            />
          </Link>
          <Link to="/questions">
            <StatCard
              label="Soru"
              value={formatNumber(stats.questions.total)}
              hint={`${formatNumber(stats.questions.ai)} yapay zeka · ${formatNumber(stats.questions.educator)} eğitimci`}
              icon={<QuestionIcon className="size-5" />}
              tone="warning"
            />
          </Link>
          <Link to="/organizations">
            <StatCard
              label="Kurum"
              value={formatNumber(stats.organizations.total)}
              hint={`${formatNumber(stats.papers.total)} sınav kağıdı · ${formatNumber(stats.roster.linked)}/${formatNumber(stats.roster.total)} listedeki öğrenci hesaba bağlı`}
              icon={<BuildingIcon className="size-5" />}
              tone="neutral"
            />
          </Link>
        </div>
      ) : null}

      <Card>
        <CardHeader
          title="Kullanıcı durumu"
          description={
            stats
              ? `${formatNumber(stats.users.total)} kullanıcı`
              : 'Veri bekleniyor'
          }
        />

        {stats ? (
          <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-3">
            <UserStatusRow
              label="Aktif"
              value={stats.users.active}
              total={stats.users.total}
              tone="success"
            />
            <UserStatusRow
              label="Pasif"
              value={stats.users.passive}
              total={stats.users.total}
              tone="warning"
            />
            <UserStatusRow
              label="Yasaklı"
              value={stats.users.banned}
              total={stats.users.total}
              tone="danger"
            />
          </div>
        ) : (
          <p className="px-5 py-10 text-center text-sm text-slate-500">
            Kullanıcı dağılımı, dashboard ucu hazır olduğunda burada görünecek.
          </p>
        )}
      </Card>
    </div>
  )
}
