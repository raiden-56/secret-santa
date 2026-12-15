'use client'
import type { ReactNode } from 'react'
import { MotionConfig } from 'framer-motion'
import { Toaster } from '@/components/ui/Toaster'

export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      {children}
      <Toaster />
    </MotionConfig>
  )
}
