'use client'
import { MessageCircle, Share2 } from 'lucide-react'
import { Button, type ButtonSize } from '@/components/ui/Button'
import { CopyButton } from '@/components/ui/CopyButton'
import { canNativeShare, nativeShare, whatsappUrl } from '@/lib/share'
import { useMounted } from '@/lib/useMounted'

export function ShareButtons({ url, message, title, size = 'sm', copyLabel = 'Copy link' }: { url: string; message: string; title: string; size?: ButtonSize; copyLabel?: string }) {
  const mounted = useMounted()
  return (
    <div className="flex flex-wrap gap-2">
      <CopyButton text={url} label={copyLabel} size={size} />
      <Button variant="secondary" size={size} icon={<MessageCircle className="size-4 text-[#1f9d55]" />} onClick={() => window.open(whatsappUrl(`${message}\n${url}`), '_blank', 'noopener,noreferrer')}>
        WhatsApp
      </Button>
      {mounted && canNativeShare() && (
        <Button variant="secondary" size={size} icon={<Share2 className="size-4" />} onClick={() => void nativeShare({ title, text: message, url })}>
          Share
        </Button>
      )}
    </div>
  )
}
