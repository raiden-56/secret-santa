'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, Mail } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { authClient } from '@/lib/auth-client'
import { safeNext } from '@/lib/safe-next'

function GoogleButton({ next }: { next: string }) {
  const [busy, setBusy] = useState(false)
  return (
    <>
      <Button
        variant="secondary"
        className="w-full"
        loading={busy}
        onClick={async () => {
          setBusy(true)
          await authClient.signIn.social({ provider: 'google', callbackURL: next })
          setBusy(false)
        }}
        icon={
          <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
            <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z" />
            <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" />
            <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1z" />
            <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" />
          </svg>
        }
      >
        Continue with Google
      </Button>
      <div className="my-5 flex items-center gap-3 text-xs font-semibold text-muted">
        <span className="h-px flex-1 bg-line" /> or with email <span className="h-px flex-1 bg-line" />
      </div>
    </>
  )
}

export function AuthForm({ mode, next, google }: { mode: 'sign-in' | 'sign-up'; next?: string; google: boolean }) {
  const router = useRouter()
  const target = safeNext(next)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (mode === 'sign-up' && name.trim().length < 1) return setError('Tell us your name so friends recognise you.')
    if (password.length < 8) return setError('Your password needs at least 8 characters.')
    setBusy(true)
    const res =
      mode === 'sign-up'
        ? await authClient.signUp.email({ name: name.trim().slice(0, 60), email: email.trim(), password })
        : await authClient.signIn.email({ email: email.trim(), password })
    setBusy(false)
    if (res.error) {
      const msg = res.error.message ?? ''
      setError(
        res.error.status === 429
          ? 'Too many attempts. Wait a minute and try again.'
          : mode === 'sign-in'
            ? 'That email and password don’t match. Check them and try again.'
            : /exist/i.test(msg)
              ? 'An account with this email already exists. Sign in instead.'
              : msg || 'We couldn’t create your account. Please try again.',
      )
      return
    }
    router.push(target)
    router.refresh()
  }

  const other = mode === 'sign-in' ? '/sign-up' : '/sign-in'
  const otherHref = next ? `${other}?next=${encodeURIComponent(target)}` : other

  return (
    <div>
      {google && <GoogleButton next={target} />}
      <form onSubmit={submit} className="space-y-4" noValidate>
        {mode === 'sign-up' && (
          <Field label="Your name" hint="This is the name others see in your events.">
            <Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={60} required />
          </Field>
        )}
        <Field label="Email">
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" required />
        </Field>
        <div className="relative">
          <Field label="Password" hint={mode === 'sign-up' ? 'At least 8 characters.' : undefined}>
            <Input
              type={show ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'}
              className="pr-11"
              required
            />
          </Field>
          <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-[34px] rounded-lg p-1.5 text-muted hover:text-ink" aria-label={show ? 'Hide password' : 'Show password'}>
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        {error && (
          <p role="alert" className="rounded-xl bg-cranberry-50 px-3.5 py-2.5 text-sm font-medium text-cranberry-700 dark:bg-cranberry-700/20 dark:text-cranberry-200">
            {error}
          </p>
        )}
        <Button type="submit" variant="festive" className="w-full" loading={busy} icon={<Mail className="size-4" />}>
          {mode === 'sign-up' ? 'Create my account' : 'Sign in'}
        </Button>
      </form>
      <div className="mt-6 flex flex-wrap justify-between gap-2 text-sm">
        <Link href={otherHref} className="font-semibold text-pine-ink hover:underline">
          {mode === 'sign-in' ? 'New here? Create an account' : 'Already have an account? Sign in'}
        </Link>
        {mode === 'sign-in' && (
          <Link href="/forgot-password" className="text-muted hover:text-ink">
            Forgot password?
          </Link>
        )}
      </div>
    </div>
  )
}
