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
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-50 px-4 py-10">
      <div
        className="pointer-events-none absolute -top-40 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-brand-100/70 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-xl bg-brand-600 text-lg font-bold text-white shadow-sm">
            M
          </div>
          <h1 className="text-2xl font-semibold text-slate-900">Menthor Panel</h1>
          <p className="mt-1 text-sm text-slate-500">Devam etmek için oturum açın.</p>
        </div>

        <form
          onSubmit={onSubmit}
          noValidate
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
        >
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

        <p className="mt-6 text-center text-xs text-slate-400">
          Yalnızca yetkili personel erişimi.
        </p>
      </div>
    </div>
  )
}
