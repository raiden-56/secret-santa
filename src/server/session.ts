import 'server-only'
import { cache } from 'react'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'

export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }))

export async function getUser() {
  return (await getSession())?.user ?? null
}

/** For pages: sends signed-out visitors to sign in, then back here. */
export async function requireUser(returnTo: string) {
  const user = await getUser()
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(returnTo)}`)
  return user
}
