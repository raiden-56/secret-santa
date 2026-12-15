'use client'
import { motion } from 'framer-motion'
import { BookOpen, Check, ExternalLink, Gamepad2, Gem, Gift, Home, Pencil, Shirt, ShoppingBag, Sparkles, Trash2, Tv, type LucideIcon } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button, IconButton } from '@/components/ui/Button'
import { CATEGORY_LABEL, PRIORITY_LABEL } from '@/lib/labels'
import { formatMoney } from '@/lib/format'
import { hostOf, safeUrl } from '@/lib/sanitize'
import { WISH_CATEGORIES, type WishCategory, type WishPriority } from '@/lib/types'
import { cn } from '@/lib/cn'

export interface WishData {
  id: string
  title: string
  notes: string
  url: string | null
  price: number | null
  category: string
  priority: string
}

const ICON: Record<WishCategory, LucideIcon> = { electronics: Tv, fashion: Shirt, books: BookOpen, accessories: Gem, home: Home, gaming: Gamepad2, experiences: Sparkles, other: Gift }
const TINT: Record<WishCategory, string> = {
  electronics: 'from-pine-100 to-pine-50 text-pine-700',
  fashion: 'from-cranberry-100 to-cranberry-50 text-cranberry-600',
  books: 'from-gold-200 to-gold-100 text-gold-600',
  accessories: 'from-gold-100 to-cranberry-50 text-cranberry-600',
  home: 'from-pine-50 to-gold-100 text-pine-700',
  gaming: 'from-pine-100 to-gold-100 text-pine-700',
  experiences: 'from-cranberry-50 to-gold-100 text-cranberry-600',
  other: 'from-gold-100 to-pine-50 text-gold-600',
}

const asCategory = (c: string): WishCategory => ((WISH_CATEGORIES as readonly string[]).includes(c) ? (c as WishCategory) : 'other')

export function WishCard({
  item,
  currency,
  onEdit,
  onRemove,
  reservation,
}: {
  item: WishData
  currency: string
  onEdit?: () => void
  onRemove?: () => void
  /** Only given to the Santa. The wishlist owner never sees reservation state. */
  reservation?: { state: 'me' | 'other' | null; busy: boolean; onToggle: () => void }
}) {
  const category = asCategory(item.category)
  const Icon = ICON[category]
  const url = item.url ? safeUrl(item.url) : null
  const taken = reservation?.state === 'other'
  return (
    <motion.article layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} className={cn('card flex flex-col overflow-hidden text-ink', taken && 'opacity-60')}>
      <div className={cn('relative flex h-28 items-center justify-center bg-gradient-to-br dark:from-surface-2 dark:to-surface-2', TINT[category])}>
        <Icon className="size-11 opacity-80" aria-hidden />
        <Badge tone="neutral" className="absolute left-3 top-3 bg-surface/90">
          {CATEGORY_LABEL[category]}
        </Badge>
        {item.priority === 'high' && (
          <Badge tone="cranberry" className="absolute right-3 top-3 bg-cranberry-50/95">
            ♥ Top wish
          </Badge>
        )}
        {reservation?.state && (
          <Badge tone={reservation.state === 'me' ? 'success' : 'gold'} className="absolute bottom-3 left-3 bg-surface/95" icon={<Check className="size-3" />}>
            {reservation.state === 'me' ? 'You’re getting this' : 'Someone’s getting this'}
          </Badge>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h4 className="font-semibold leading-snug">{item.title}</h4>
          {item.price != null && <span className="shrink-0 font-display font-semibold text-pine-ink">{formatMoney(item.price, currency)}</span>}
        </div>
        {item.notes && <p className="mt-1.5 line-clamp-3 whitespace-pre-line text-sm text-muted">{item.notes}</p>}
        <p className="mt-3 text-xs font-medium text-muted">{PRIORITY_LABEL[(item.priority as WishPriority) ?? 'medium'] ?? ''}</p>
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
          {url && (
            <a href={url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1.5 text-sm font-semibold text-pine-ink underline-offset-4 hover:underline">
              <ShoppingBag className="size-4" aria-hidden /> {hostOf(url) || 'View'} <ExternalLink className="size-3" aria-hidden />
            </a>
          )}
          <span className="flex-1" />
          {reservation && !taken && (
            <Button size="sm" variant={reservation.state === 'me' ? 'ghost' : 'secondary'} loading={reservation.busy} onClick={reservation.onToggle}>
              {reservation.state === 'me' ? 'Undo' : 'I’ll get this'}
            </Button>
          )}
          {onEdit && (
            <IconButton label={`Edit ${item.title}`} onClick={onEdit}>
              <Pencil className="size-4" />
            </IconButton>
          )}
          {onRemove && (
            <IconButton label={`Delete ${item.title}`} onClick={onRemove} className="hover:text-cranberry-600">
              <Trash2 className="size-4" />
            </IconButton>
          )}
        </div>
      </div>
    </motion.article>
  )
}
