import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { MenuIcon } from '../ui/icons'
import { AppSidebar } from './AppSidebar'

const TITLES: [prefix: string, title: string][] = [
  ['/masters/', 'Eğitimci Profili'],
  ['/masters', 'Eğitimciler'],
  ['/classrooms', 'Sınıflar'],
  ['/calendar', 'Takvim'],
  ['/assignments', 'Ödevler'],
  ['/subjects', 'Dersler'],
  ['/exams', 'Tüm Sınavlar'],
  ['/questions', 'Tüm Sorular'],
  ['/roadmaps', 'Yol Haritaları'],
  ['/organizations', 'Kurumlar'],
  ['/menthorq', 'MenthorQ Yetenekleri'],
  ['/accounts', 'Panel Kullanıcıları'],
]

function resolveTitle(pathname: string): string {
  const match = TITLES.find(([prefix]) => pathname.startsWith(prefix))

  if (match) {
    return match[1]
  }

  if (pathname.startsWith('/students/')) {
    return 'Öğrenci Profili'
  }

  if (pathname.startsWith('/students')) {
    return 'Öğrenciler (Genel Kullanıcılar)'
  }

  if (pathname.startsWith('/dashboard')) {
    return 'Panel'
  }

  return 'Menthor Panel'
}

export function AppLayout() {
  const [isSidebarOpen, setSidebarOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    setSidebarOpen(false)
  }, [location.pathname])

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        <AppSidebar />
      </aside>

      {isSidebarOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <div className="absolute inset-y-0 left-0 w-64 shadow-xl">
            <AppSidebar onClose={() => setSidebarOpen(false)} />
          </div>
        </div>
      ) : null}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Menüyü aç"
            className="rounded-lg p-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 lg:hidden"
          >
            <MenuIcon className="size-5" />
          </button>

          <h1 className="truncate text-base font-semibold text-slate-900">
            {resolveTitle(location.pathname)}
          </h1>
        </header>

        <main className="px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
