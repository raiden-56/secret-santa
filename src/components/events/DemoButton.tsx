'use client'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { toast } from '@/components/ui/toast'
import { createDemoAction } from '@/server/actions'

export function DemoButton({ auto = false, variant = 'secondary' }: { auto?: boolean; variant?: 'secondary' | 'ghost' }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const started = useRef(false)
  const create = async () => {
    if (started.current) return
    started.current = true
    setBusy(true)
    const res = await createDemoAction()
    setBusy(false)
    if (!res.ok) {
      started.current = false
      toast.error('Couldn’t create the demo', res.error)
      return
    }
    router.replace(`/events/${res.data.id}`)
  }
  useEffect(() => {
    if (auto) void create()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto])
  return (
    <Button variant={variant} loading={busy} onClick={create} icon={<Sparkles className="size-4" />}>
      Try a demo event
    </Button>
  )
}
