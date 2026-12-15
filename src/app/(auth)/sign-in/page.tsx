import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/auth/AuthForm'
import { safeNext } from '@/lib/safe-next'
import { AuthShell } from '@/components/auth/AuthShell'
import { googleEnabled } from '@/lib/auth'
import { getUser } from '@/server/session'

export const metadata: Metadata = { title: 'Sign in' }

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams
  if (await getUser()) redirect(safeNext(next))
  return (
    <AuthShell title="Welcome back" subtitle="Sign in to see your events and your Secret Santa match.">
      <AuthForm mode="sign-in" next={next} google={googleEnabled} />
    </AuthShell>
  )
}
