import { avatarColors } from '@/lib/avatar'
import { initials } from '@/lib/format'
import { cn } from '@/lib/cn'

export function Avatar({ name, seed, size = 40, className }: { name: string; seed?: string; size?: number; className?: string }) {
  const { fg, bg } = avatarColors(seed ?? name)
  return (
    <span
      aria-hidden
      className={cn('inline-flex shrink-0 items-center justify-center rounded-full font-display font-semibold ring-2 ring-surface', className)}
      style={{ width: size, height: size, background: bg, color: fg, fontSize: Math.max(11, size * 0.38) }}
    >
      {initials(name)}
    </span>
  )
}

export function AvatarStack({ names, max = 5, size = 32 }: { names: Array<{ id: string; name: string }>; max?: number; size?: number }) {
  const shown = names.slice(0, max)
  const extra = names.length - shown.length
  return (
    <div className="flex items-center -space-x-2">
      {shown.map((p) => (
        <Avatar key={p.id} name={p.name} seed={p.id} size={size} />
      ))}
      {extra > 0 && (
        <span className="inline-flex items-center justify-center rounded-full bg-surface-2 text-xs font-semibold text-muted ring-2 ring-surface" style={{ width: size, height: size }}>
          +{extra}
        </span>
      )}
    </div>
  )
}
