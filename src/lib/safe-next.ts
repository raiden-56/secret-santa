/** Only allow same-site relative redirects after sign-in (blocks //evil.com and /\evil.com). */
export function safeNext(next: string | undefined | null): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return '/dashboard'
  return next
}
