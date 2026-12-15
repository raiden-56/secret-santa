import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import type { EventStatus } from '@/lib/types'
import { STATUS_LABEL } from '@/lib/labels'

export type BadgeTone = 'pine' | 'cranberry' | 'gold' | 'neutral' | 'success' | 'warning'

const tones: Record<BadgeTone, string> = {
  pine: 'bg-pine-50 text-pine-700 ring-pine-200/60 dark:bg-pine-700/25 dark:text-pine-200 dark:ring-pine-600/40',
  cranberry: 'bg-cranberry-50 text-cranberry-700 ring-cranberry-200/60 dark:bg-cranberry-700/25 dark:text-cranberry-200 dark:ring-cranberry-700/50',
  gold: 'bg-gold-100 text-gold-600 ring-gold-300/60 dark:bg-gold-500/15 dark:text-gold-300 dark:ring-gold-500/30',
  neutral: 'bg-surface-2 text-muted ring-line',
  success: 'bg-pine-50 text-success ring-pine-200/60 dark:bg-pine-700/25 dark:text-pine-200 dark:ring-pine-600/40',
  warning: 'bg-gold-100 text-warning ring-gold-300/60 dark:bg-gold-500/15 dark:text-gold-300 dark:ring-gold-500/30',
}

export function Badge({ tone = 'neutral', icon, children, className }: { tone?: BadgeTone; icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset', tones[tone], className)}>
      {icon}
      {children}
    </span>
  )
}

const STATUS_TONE: Record<EventStatus, BadgeTone> = {
  open: 'gold',
  ready: 'pine',
  drawn: 'cranberry',
  completed: 'success',
  archived: 'neutral',
}

export function StatusBadge({ status }: { status: EventStatus }) {
  return (
    <Badge tone={STATUS_TONE[status]}>
      <span className={cn('size-1.5 rounded-full bg-current', status === 'ready' && 'animate-pulse')} aria-hidden />
      {STATUS_LABEL[status]}
    </Badge>
  )
}
