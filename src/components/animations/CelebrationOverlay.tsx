'use client'
import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useMounted } from '@/lib/useMounted'
import { AnimatePresence, motion } from 'framer-motion'
import { GiftBox, type GiftState } from '@/components/animations/GiftBox'
import { Sparkles } from '@/components/animations/Sparkles'
import { Snowfall } from '@/components/animations/Snowfall'
import { celebrate } from '@/components/animations/celebrate'

interface Props {
  open: boolean
  title: string
  children?: ReactNode
  actions?: ReactNode
  onClose: () => void
}

/** Full-screen festive moment: gift wobbles, bursts open, confetti flies. */
export function CelebrationOverlay({ open, title, children, actions, onClose }: Props) {
  const mounted = useMounted()
  const [state, setState] = useState<GiftState>('idle')
  useEffect(() => {
    if (!open) {
      setState('idle')
      return
    }
    const a = setTimeout(() => setState('shaking'), 250)
    const b = setTimeout(() => {
      setState('open')
      celebrate('cannons')
    }, 1150)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(a)
      clearTimeout(b)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  if (!mounted) return null
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[55] flex items-center justify-center overflow-hidden bg-pine-800/95 px-6 text-center text-ivory backdrop-blur-sm"
        >
          <Snowfall className="absolute" count={30} />
          <Sparkles count={20} />
          <div className="relative flex max-w-lg flex-col items-center">
            <GiftBox state={state} size={220} />
            <AnimatePresence>
              {state === 'open' && (
                <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.5 }}>
                  <h2 className="mt-4 text-4xl font-semibold text-gold-300">{title}</h2>
                  {children && <div className="mt-3 text-lg text-ivory/80">{children}</div>}
                  <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">{actions}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
