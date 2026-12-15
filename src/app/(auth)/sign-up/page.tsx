import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/auth/AuthForm'
import { safeNext } from '@/lib/safe-next'
import { AuthShell } from '@/components/auth/AuthShell'
import { googleEnabled } from '@/lib/auth'
import { getUser } from '@/server/session'

export const metadata: Metadata = { title: 'Create an account' }

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams
  if (await getUser()) redirect(safeNext(next))
  return (
    <AuthShell title="Join the fun" subtitle="Create a free account to organise or join a Secret Santa. We only ask for your name and email.">
      <AuthForm mode="sign-up" next={next} google={googleEnabled} />
    </AuthShell>
  )
}
