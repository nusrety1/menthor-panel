import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { normalizeApiError } from '../../lib/api'
import { useAuth } from './useAuth'

const loginSchema = z.object({
  email: z
    .string()
    .min(1, 'E-posta adresi zorunludur.')
    .email('Geçerli bir e-posta adresi girin.'),
  password: z.string().min(6, 'Parola en az 6 karakter olmalıdır.'),
})

type LoginFormValues = z.infer<typeof loginSchema>

const HIGHLIGHTS = [
  'Eğitimci ve öğrenci yönetimi',
  'Kurum bazlı yetkilendirme',
  'Sınav, soru ve içerik takibi',
] as const

export function LoginPage() {
  const { login, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/dashboard'

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)

    try {
      await login(values)
      navigate(redirectTo, { replace: true })
    } catch (error) {
      const normalized = normalizeApiError(error)
      setFormError(normalized.message)

      for (const [field, messages] of Object.entries(normalized.fieldErrors)) {
        if (field === 'email' || field === 'password') {
          setError(field, { type: 'server', message: messages[0] })
        }
      }
    }
  })

  return (
    <div className="flex min-h-screen bg-white">
      {/* Marka paneli — yalnızca geniş ekran */}
      <aside className="relative hidden w-1/2 overflow-hidden bg-gradient-to-br from-[#0b1f4b] via-[#15337a] to-[#2563eb] lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <div
          className="pointer-events-none absolute -top-24 -left-24 size-96 rounded-full bg-white/10 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -right-28 bottom-0 size-[28rem] rounded-full bg-sky-400/20 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative flex items-center gap-2 text-white">
          <span className="flex size-9 items-center justify-center rounded-xl bg-white/15 text-lg font-black backdrop-blur">
            M
          </span>
          <span className="text-lg font-semibold tracking-tight">Menthor</span>
          <span className="ml-1 rounded-full border border-white/25 px-2.5 py-0.5 text-xs font-medium text-white/80">
            Yönetim Paneli
          </span>
        </div>

        <div className="relative max-w-md">
          <h1 className="text-3xl font-bold leading-tight text-white xl:text-4xl">
            Eğitimi tek panelden yönetin.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-white/70">
            Eğitimciler, öğrenciler, kurumlar ve içeriklerin tamamı tek yerde. Hızlıca inceleyin, yönetin ve
            yetkilendirin.
          </p>

          <ul className="mt-8 space-y-3">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-center gap-3 text-sm text-white/90">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-white/15">
                  <CheckIcon />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/50">
          © {new Date().getFullYear()} Menthor · Yalnızca yetkili personel erişimi
        </p>
      </aside>

      {/* Giriş formu */}
      <main className="flex w-full flex-col items-center justify-center px-5 py-10 sm:px-8 lg:w-1/2">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex flex-col items-center text-center">
            <img src="/menthor-logo.webp" alt="Menthor" className="h-42 w-auto" />
            <p className="mt-1 text-sm text-slate-500">Devam etmek için hesabınızla oturum açın.</p>
          </div>

          <form onSubmit={onSubmit} noValidate className="space-y-5">
            {formError ? <Alert>{formError}</Alert> : null}

            <Input
              id="email"
              type="email"
              label="E-posta"
              placeholder="ornek@menthor.com"
              autoComplete="email"
              error={errors.email?.message}
              {...register('email')}
            />

            <Input
              id="password"
              type="password"
              label="Parola"
              placeholder="••••••••"
              autoComplete="current-password"
              error={errors.password?.message}
              {...register('password')}
            />

            <Button type="submit" className="w-full" isLoading={isSubmitting}>
              Giriş yap
            </Button>
          </form>

          <p className="mt-8 text-center text-xs text-slate-400 lg:hidden">
            Yalnızca yetkili personel erişimi.
          </p>
        </div>
      </main>
    </div>
  )
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="size-3 text-white">
      <path
        fillRule="evenodd"
        d="M16.704 5.29a1 1 0 0 1 .006 1.414l-7.2 7.3a1 1 0 0 1-1.42.006l-3.8-3.8a1 1 0 1 1 1.414-1.414l3.09 3.09 6.496-6.59a1 1 0 0 1 1.414-.006Z"
        clipRule="evenodd"
      />
    </svg>
  )
}
