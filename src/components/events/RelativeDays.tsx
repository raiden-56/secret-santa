'use client'
import { relativeDays } from '@/lib/format'
import { useMounted } from '@/lib/useMounted'

/** "In 3 days" in the visitor's own timezone; nothing during server render. */
export function RelativeDays({ iso, className }: { iso: string; className?: string }) {
  const mounted = useMounted()
  if (!mounted) return null
  return <span className={className}>· {relativeDays(iso)}</span>
}
