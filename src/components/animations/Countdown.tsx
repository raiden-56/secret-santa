'use client'
import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { toDate } from '@/lib/format'
import { cn } from '@/lib/cn'
import { useMounted } from '@/lib/useMounted'

function parts(target: Date | null, now: number) {
  if (!target) return null
  const diff = Math.max(0, target.getTime() - now)
  return {
    done: diff === 0,
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff / 3_600_000) % 24),
    minutes: Math.floor((diff / 60_000) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  }
}

function Unit({ value, label, dark }: { value: number; label: string; dark?: boolean }) {
  const text = String(value).padStart(2, '0')
  return (
    <div className={cn('flex min-w-[64px] flex-col items-center rounded-2xl px-3 py-3 sm:min-w-[84px]', dark ? 'bg-white/10 ring-1 ring-white/15' : 'bg-surface-2 ring-1 ring-line')}>
      <div className="relative h-9 overflow-hidden sm:h-11">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={text}
            initial={{ y: '-100%', opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="block font-display text-3xl font-semibold tabular-nums sm:text-4xl"
          >
            {text}
          </motion.span>
        </AnimatePresence>
      </div>
      <span className={cn('mt-1 text-[11px] font-semibold', dark ? 'text-ivory/70' : 'text-muted')}>{label}</span>
    </div>
  )
}

export function Countdown({ date, dark, compact, doneLabel = 'It’s gift day! 🎁' }: { date: string; dark?: boolean; compact?: boolean; doneLabel?: string }) {
  const target = toDate(date)
  // The time is read only in the browser: the server (UTC on Vercel) and the
  // visitor's timezone differ, and seconds move between render and hydration.
  const mounted = useMounted()
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    setNow(Date.now())
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  if (!target) return <p className="text-muted">No date set</p>
  if (!mounted) {
    if (compact) return <span className="tabular-nums text-muted">––d ––h ––m</span>
    return (
      <div className="flex gap-2 sm:gap-3" aria-hidden>
        {['DAYS', 'HOURS', 'MINS', 'SECS'].map((label) => (
          <div key={label} className={cn('flex min-w-[64px] flex-col items-center rounded-2xl px-3 py-3 sm:min-w-[84px]', dark ? 'bg-white/10 ring-1 ring-white/15' : 'bg-surface-2 ring-1 ring-line')}>
            <span className="block h-9 font-display text-3xl font-semibold opacity-40 sm:h-11 sm:text-4xl">––</span>
            <span className={cn('mt-1 text-[11px] font-semibold', dark ? 'text-ivory/70' : 'text-muted')}>{label}</span>
          </div>
        ))}
      </div>
    )
  }
  const p = parts(target, now)
  if (!p) return <p className="text-muted">No date set</p>
  if (p.done) return <p className={cn('font-display text-2xl font-semibold', dark ? 'text-gold-300' : 'text-cranberry-600')}>{doneLabel}</p>
  if (compact) {
    return (
      <span className="tabular-nums">
        {p.days}d {String(p.hours).padStart(2, '0')}h {String(p.minutes).padStart(2, '0')}m
      </span>
    )
  }
  return (
    <div className="flex gap-2 sm:gap-3" role="timer" aria-label={`${p.days} days, ${p.hours} hours, ${p.minutes} minutes to go`}>
      <Unit value={p.days} label="DAYS" dark={dark} />
      <Unit value={p.hours} label="HOURS" dark={dark} />
      <Unit value={p.minutes} label="MINS" dark={dark} />
      <Unit value={p.seconds} label="SECS" dark={dark} />
    </div>
  )
}
