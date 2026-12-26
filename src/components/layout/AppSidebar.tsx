import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../features/auth/useAuth'
import { cn } from '../../utils/cn'
import {
  AcademicCapIcon,
  BookIcon,
  BuildingIcon,
  CalendarIcon,
  ClipboardIcon,
  CloseIcon,
  DashboardIcon,
  DocumentIcon,
  LayersIcon,
  LogoutIcon,
  QuestionIcon,
  RouteIcon,
  ShieldIcon,
  SparklesIcon,
  UsersIcon,
} from '../ui/icons'

const navigation = [
  { to: '/dashboard', label: 'Panel', icon: DashboardIcon, superOnly: false },
  { to: '/masters', label: 'Eğitimciler', icon: AcademicCapIcon, superOnly: false },
  { to: '/calendar', label: 'Takvim', icon: CalendarIcon, superOnly: false },
  { to: '/assignments', label: 'Ödevler', icon: ClipboardIcon, superOnly: false },
  { to: '/classrooms', label: 'Sınıflar', icon: LayersIcon, superOnly: false },
  { to: '/subjects', label: 'Dersler', icon: BookIcon, superOnly: false },
  { to: '/students', label: 'Öğrenciler', icon: UsersIcon, superOnly: false },
  { to: '/exams', label: 'Tüm Sınavlar', icon: DocumentIcon, superOnly: false },
  { to: '/questions', label: 'Tüm Sorular', icon: QuestionIcon, superOnly: false },
  { to: '/roadmaps', label: 'Yol Haritaları', icon: RouteIcon, superOnly: true },
  { to: '/menthorq', label: 'MenthorQ Yetenekleri', icon: SparklesIcon, superOnly: true },
  { to: '/organizations', label: 'Kurumlar', icon: BuildingIcon, superOnly: true },
  { to: '/accounts', label: 'Panel Kullanıcıları', icon: ShieldIcon, superOnly: true },
] as const

function initialsOf(name: string): string {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase()

  return initials || 'P'
}

export function AppSidebar({ onClose }: { onClose?: () => void }) {
  const { user, logout, isSuperAdmin } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex h-full flex-col bg-slate-900">
      <div className="flex h-16 items-center gap-3 px-5">
        <span
          className="block size-10 shrink-0 rounded-xl bg-white bg-no-repeat shadow-sm ring-1 ring-black/5"
          style={{
            backgroundImage: "url('/menthor-logo.webp')",
            backgroundSize: '88px 88px',
            backgroundPosition: '-25px -15px',
          }}
          role="img"
          aria-label="Menthor"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-white">Menthor</p>
          <p className="truncate text-xs text-slate-400">Yönetim Paneli</p>
        </div>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Menüyü kapat"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <CloseIcon className="size-5" />
          </button>
        ) : null}
      </div>

      <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-4">
        {navigation
          .filter(({ superOnly }) => isSuperAdmin || !superOnly)
          .map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onClose}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3.5 rounded-xl px-3.5 py-3 text-[15px] font-medium transition-colors',
                isActive
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-400 hover:bg-white/5 hover:text-white',
              )
            }
          >
            <Icon className="size-[22px] shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-lg px-2 py-2">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-semibold text-white">
            {initialsOf(user?.name ?? '')}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{user?.name}</p>
            <p className="truncate text-xs text-slate-400">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Çıkış yap"
            title="Çıkış yap"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <LogoutIcon className="size-5" />
          </button>
        </div>
      </div>
    </div>
  )
}
