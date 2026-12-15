'use client'
import { motion, useReducedMotion } from 'framer-motion'

/** Glowing gold particles drifting upward. Deterministic layout, no per-render randomness. */
export function Sparkles({ count = 18, className = '' }: { count?: number; className?: string }) {
  const reduced = useReducedMotion()
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {Array.from({ length: count }, (_, i) => {
        const left = (i * 53) % 100
        const top = 20 + ((i * 29) % 70)
        const size = 3 + (i % 4) * 1.5
        const dur = 4 + (i % 5)
        return (
          <motion.span
            key={i}
            className="absolute rounded-full bg-gold-300"
            style={{ left: `${left}%`, top: `${top}%`, width: size, height: size, boxShadow: '0 0 10px 2px rgba(229,201,142,0.75)' }}
            animate={reduced ? { opacity: 0.6 } : { y: [0, -40, -80], opacity: [0, 1, 0] }}
            transition={reduced ? undefined : { duration: dur, repeat: Infinity, delay: (i * 0.37) % dur, ease: 'easeOut' }}
          />
        )
      })}
    </div>
  )
}

export function Star({ className = '', size = 16 }: { className?: string; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden>
      <path d="M12 1.5l2.6 7.1 7.4.3-5.8 4.6 2 7.2L12 16.6l-6.2 4.1 2-7.2L2 8.9l7.4-.3L12 1.5z" fill="currentColor" />
    </svg>
  )
}
