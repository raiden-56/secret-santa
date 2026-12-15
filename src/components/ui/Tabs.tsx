'use client'
import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/cn'

export interface TabItem<T extends string> {
  id: T
  label: string
  icon?: ReactNode
  count?: number
}

export function Tabs<T extends string>({ items, value, onChange, layoutId = 'tabs' }: { items: TabItem<T>[]; value: T; onChange: (v: T) => void; layoutId?: string }) {
  return (
    <div role="tablist" className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0">
      {items.map((t) => {
        const active = t.id === value
        return (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(t.id)}
            className={cn('relative flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors', active ? 'text-ivory' : 'text-muted hover:text-ink hover:bg-surface-2')}
          >
            {active && <motion.span layoutId={layoutId} className="absolute inset-0 rounded-xl bg-pine-700 dark:bg-pine-500" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
            <span className="relative flex items-center gap-2">
              {t.icon}
              {t.label}
              {t.count !== undefined && <span className={cn('rounded-full px-1.5 text-xs', active ? 'bg-white/20' : 'bg-surface-2')}>{t.count}</span>}
            </span>
          </button>
        )
      })}
    </div>
  )
}
