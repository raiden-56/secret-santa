import type { Metadata } from 'next'
import { AuthShell } from '@/components/auth/AuthShell'
import { ForgotPasswordForm } from '@/components/auth/ResetForms'
import { emailEnabled } from '@/lib/email'

export const metadata: Metadata = { title: 'Forgot password' }

export default function ForgotPasswordPage() {
  return (
    <AuthShell title="Forgot your password?" subtitle="Enter your email and we’ll send you a link to choose a new one.">
      <ForgotPasswordForm emailOn={emailEnabled()} />
    </AuthShell>
  )
}
