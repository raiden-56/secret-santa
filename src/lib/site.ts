import 'server-only'
import { headers } from 'next/headers'

/** Absolute origin of this deployment, for links that are shared outside the app. */
export async function siteOrigin(): Promise<string> {
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host')
  if (host) {
    const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') || host.startsWith('127.') ? 'http' : 'https')
    return `${proto}://${host}`
  }
  return process.env.BETTER_AUTH_URL ?? 'http://localhost:3000'
}
