import type { ReactNode } from 'react'
import { HollySprig } from '@/components/animations/HeroIllustration'

export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children: ReactNode }) {
  return (
    <div className="relative px-4 py-12 sm:py-16">
      <div className="paper-texture absolute inset-0 -z-10 opacity-60" aria-hidden />
      <div className="card mx-auto max-w-md p-6 sm:p-8">
        <HollySprig size={44} />
        <h1 className="mt-3 text-3xl font-semibold">{title}</h1>
        {subtitle && <p className="mt-2 text-[15px] text-muted">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  )
}
