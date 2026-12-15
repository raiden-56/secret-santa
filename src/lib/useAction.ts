'use client'
import { useCallback, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from '@/components/ui/toast'
import type { ActionResult } from '@/server/actions'

/** Runs a server action, shows errors as toasts and refreshes server data on success. */
export function useAction() {
  const router = useRouter()
  const [pending, setPending] = useState<string | null>(null)
  const run = useCallback(
    async <T,>(key: string, fn: () => Promise<ActionResult<T>>, opts: { success?: string; refresh?: boolean } = {}): Promise<T | undefined> => {
      setPending(key)
      try {
        const res = await fn()
        if (!res.ok) {
          toast.error(res.error)
          return undefined
        }
        if (opts.success) toast.success(opts.success)
        if (opts.refresh !== false) router.refresh()
        return res.data
      } catch {
        toast.error('Couldn’t reach the server. Check your connection and try again.')
        return undefined
      } finally {
        setPending(null)
      }
    },
    [router],
  )
  return { run, pending }
}
