'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { authClient } from '@/lib/auth-client'

export function ForgotPasswordForm({ emailOn }: { emailOn: boolean }) {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  if (!emailOn) {
    return <p className="text-[15px] text-muted">Password reset by email isn’t switched on for this site yet. Ask the person who runs it to add an email provider, or create a new account.</p>
  }
  if (sent) {
    return <p className="text-[15px]">If an account exists for <strong>{email}</strong>, a reset link is on its way. Check your inbox (and spam folder).</p>
  }
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        await authClient.requestPasswordReset({ email: email.trim(), redirectTo: '/reset-password' })
        setBusy(false)
        setSent(true)
      }}
    >
      <Field label="Email">
        <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
      </Field>
      <Button type="submit" variant="festive" className="w-full" loading={busy}>
        Send reset link
      </Button>
    </form>
  )
}

export function ResetPasswordForm({ token }: { token?: string }) {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  if (!token) return <p className="text-[15px] text-muted">This reset link is missing its code. <Link href="/forgot-password" className="font-semibold text-pine-ink">Request a new one</Link>.</p>
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault()
        if (password.length < 8) return setError('Use at least 8 characters.')
        setBusy(true)
        const res = await authClient.resetPassword({ newPassword: password, token })
        setBusy(false)
        if (res.error) return setError('This link has expired. Request a new one.')
        router.push('/sign-in')
      }}
    >
      <Field label="New password" error={error ?? undefined}>
        <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required />
      </Field>
      <Button type="submit" variant="festive" className="w-full" loading={busy}>
        Save new password
      </Button>
    </form>
  )
}
