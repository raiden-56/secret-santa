'use client'
import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Button, type ButtonSize, type ButtonVariant } from './Button'
import { copyText } from '@/lib/share'
import { toast } from './toast'

export function CopyButton({ text, label = 'Copy', copiedLabel = 'Copied', variant = 'secondary', size = 'sm', getText, className }: { text?: string; getText?: () => Promise<string>; label?: string; copiedLabel?: string; variant?: ButtonVariant; size?: ButtonSize; className?: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle')
  return (
    <Button
      variant={variant}
      size={size}
      className={className}
      loading={state === 'busy'}
      icon={state === 'done' ? <Check className="size-4" /> : <Copy className="size-4" />}
      onClick={async () => {
        try {
          setState('busy')
          const value = getText ? await getText() : text ?? ''
          const ok = await copyText(value)
          if (!ok) throw new Error('Clipboard unavailable')
          setState('done')
          setTimeout(() => setState('idle'), 1800)
        } catch (e) {
          setState('idle')
          toast.error('Couldn’t copy', e instanceof Error ? e.message : undefined)
        }
      }}
    >
      {state === 'done' ? copiedLabel : label}
    </Button>
  )
}
