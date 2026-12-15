import type { Metadata } from 'next'
import { and, eq } from 'drizzle-orm'
import { db } from '@/db'
import { account } from '@/db/schema'
import { AccountSettings } from '@/components/auth/AccountSettings'
import { requireUser } from '@/server/session'

export const metadata: Metadata = { title: 'Account' }

export default async function AccountPage() {
  const user = await requireUser('/account')
  const [pw] = await db
    .select({ id: account.id })
    .from(account)
    .where(and(eq(account.userId, user.id), eq(account.providerId, 'credential')))
    .limit(1)
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <p className="eyebrow">Account</p>
      <h1 className="mt-1 text-4xl font-semibold">Your account</h1>
      <div className="mt-8">
        <AccountSettings name={user.name} email={user.email} hasPassword={Boolean(pw)} />
      </div>
    </div>
  )
}
