'use client'
import { motion, useReducedMotion, type Variants } from 'framer-motion'

export type GiftState = 'idle' | 'shaking' | 'open'

interface GiftBoxProps {
  state?: GiftState
  size?: number
  body?: string
  lid?: string
  ribbon?: string
  className?: string
  float?: boolean
}

/** The signature animated gift: wobbles, then the lid flies off in a burst of gold light. */
export function GiftBox({ state = 'idle', size = 240, body = '#A83245', lid = '#C23B51', ribbon = '#D8B56D', className, float = true }: GiftBoxProps) {
  const reduced = useReducedMotion()

  const boxVariants: Variants = {
    idle: reduced || !float ? { rotate: 0, y: 0 } : { rotate: 0, y: [0, -6, 0], transition: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' } },
    shaking: reduced
      ? { scale: 1.02 }
      : { rotate: [0, -6, 6, -8, 8, -4, 4, 0], y: [0, -4, 0, -6, 0, -3, 0, 0], transition: { duration: 0.9, ease: 'easeInOut' } },
    open: { rotate: 0, y: 8, transition: { type: 'spring', stiffness: 200, damping: 14 } },
  }
  const lidVariants: Variants = {
    idle: { x: 0, y: 0, rotate: 0, opacity: 1 },
    shaking: reduced ? { y: -4 } : { y: [0, -10, 0, -14, 0, -6, 0], transition: { duration: 0.9 } },
    open: reduced ? { y: -70, opacity: 0 } : { x: 70, y: -120, rotate: 32, opacity: 0, transition: { duration: 0.85, ease: [0.22, 1, 0.36, 1] } },
  }
  const glowVariants: Variants = {
    idle: { scale: 0.55, opacity: 0.35 },
    shaking: { scale: 0.75, opacity: 0.6 },
    open: { scale: 1.35, opacity: 1, transition: { duration: 0.7, ease: 'easeOut' } },
  }

  return (
    <motion.svg
      viewBox="0 0 240 240"
      width={size}
      height={size}
      className={className}
      initial={false}
      animate={state}
      role="img"
      aria-label={state === 'open' ? 'An opened gift box' : 'A wrapped gift box'}
      style={{ overflow: 'visible' }}
    >
      <defs>
        <radialGradient id="gift-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF4D6" stopOpacity="1" />
          <stop offset="45%" stopColor="#E5C98E" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#D8B56D" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="gift-shade" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.18" />
        </linearGradient>
      </defs>

      <motion.circle cx="120" cy="120" r="130" fill="url(#gift-glow)" variants={glowVariants} style={{ originX: '120px', originY: '120px' }} />

      {/* Light rays when open */}
      <motion.g
        variants={{ idle: { opacity: 0, scale: 0.6 }, shaking: { opacity: 0, scale: 0.6 }, open: { opacity: 1, scale: 1, transition: { delay: 0.2, duration: 0.6 } } }}
        style={{ originX: '120px', originY: '110px' }}
      >
        {Array.from({ length: 9 }, (_, i) => {
          const angle = -160 + i * 17.5
          return <rect key={i} x="118" y="-10" width="4" height="70" rx="2" fill="#E5C98E" opacity={0.55} transform={`rotate(${angle + 90} 120 110)`} />
        })}
      </motion.g>

      <motion.g variants={boxVariants} style={{ originX: '120px', originY: '220px' }}>
        <ellipse cx="120" cy="224" rx="78" ry="8" fill="#000" opacity="0.12" />
        {/* Body */}
        <rect x="42" y="112" width="156" height="108" rx="10" fill={body} />
        <rect x="42" y="112" width="156" height="108" rx="10" fill="url(#gift-shade)" />
        <rect x="110" y="112" width="20" height="108" fill={ribbon} />
        <rect x="110" y="112" width="6" height="108" fill="#fff" opacity="0.18" />
        {/* Snowflake pattern */}
        {[
          [70, 145],
          [168, 150],
          [78, 196],
          [160, 198],
        ].map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y})`} stroke="#FAF7F0" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round">
            <line x1="-7" y1="0" x2="7" y2="0" />
            <line x1="0" y1="-7" x2="0" y2="7" />
            <line x1="-5" y1="-5" x2="5" y2="5" />
            <line x1="-5" y1="5" x2="5" y2="-5" />
          </g>
        ))}

        {/* Lid + bow */}
        <motion.g variants={lidVariants} style={{ originX: '120px', originY: '100px' }}>
          <rect x="32" y="86" width="176" height="34" rx="8" fill={lid} />
          <rect x="32" y="110" width="176" height="10" rx="4" fill="#000" opacity="0.1" />
          <rect x="108" y="86" width="24" height="34" fill={ribbon} />
          <path d="M120 86 C 96 50, 60 58, 72 78 C 80 90, 104 88, 120 86 Z" fill={ribbon} />
          <path d="M120 86 C 144 50, 180 58, 168 78 C 160 90, 136 88, 120 86 Z" fill={ribbon} />
          <path d="M120 86 C 104 70, 84 70, 86 78" stroke="#A07C33" strokeWidth="3" fill="none" opacity="0.5" />
          <path d="M120 86 C 136 70, 156 70, 154 78" stroke="#A07C33" strokeWidth="3" fill="none" opacity="0.5" />
          <circle cx="120" cy="86" r="10" fill="#C49B4A" />
          <path d="M114 94 L 104 116 M126 94 L 136 116" stroke={ribbon} strokeWidth="7" strokeLinecap="round" />
        </motion.g>
      </motion.g>
    </motion.svg>
  )
}
