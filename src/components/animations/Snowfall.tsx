'use client'
import { memo, type CSSProperties } from 'react'
import { useReducedMotion } from 'framer-motion'

/** Lightweight CSS snowfall: a few dozen absolutely positioned dots, no JS per frame. */
export const Snowfall = memo(function Snowfall({ count = 36, className = 'fixed', tone = 'light' }: { count?: number; className?: string; tone?: 'light' | 'gold' }) {
  const enabled = true
  const reduced = useReducedMotion()
  if (!enabled || reduced) return null
  return (
    <div aria-hidden className={`${className} pointer-events-none inset-0 z-0 overflow-hidden`}>
      {Array.from({ length: count }, (_, i) => {
        const size = 3 + ((i * 7) % 6)
        const left = (i * 37) % 100
        const duration = 9 + ((i * 13) % 11)
        const delay = -((i * 3.7) % duration)
        const drift = ((i % 5) - 2) * 18
        return (
          <span
            key={i}
            className="absolute top-0 block animate-snow rounded-full"
            style={
              {
                left: `${left}%`,
                width: size,
                height: size,
                opacity: 0.35 + ((i * 11) % 5) / 10,
                background: tone === 'gold' ? '#E5C98E' : '#FFFFFF',
                boxShadow: tone === 'gold' ? '0 0 8px rgba(216,181,109,0.8)' : '0 0 6px rgba(255,255,255,0.6)',
                animationDelay: `${delay}s`,
                '--snow-duration': `${duration}s`,
                '--snow-drift': `${drift}px`,
              } as CSSProperties
            }
          />
        )
      })}
    </div>
  )
})
