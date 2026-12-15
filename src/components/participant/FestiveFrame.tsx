import type { ReactNode } from 'react'
import { Snowfall } from '@/components/animations/Snowfall'
import { Sparkles } from '@/components/animations/Sparkles'
import { OrnamentGarland } from '@/components/animations/HeroIllustration'

/** Dark pine backdrop with snow and garland for participant-facing pages. */
export function FestiveFrame({ children }: { children: ReactNode }) {
  return (
    <div className="relative overflow-hidden bg-pine-800 text-ivory">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(216,181,109,0.22),transparent_55%),radial-gradient(ellipse_at_bottom,rgba(168,50,69,0.25),transparent_60%)]" />
      <OrnamentGarland className="pointer-events-none absolute inset-x-0 top-0 h-14 w-full opacity-70" />
      <Snowfall className="absolute" count={34} />
      <Sparkles count={12} />
      <div className="relative z-10 mx-auto max-w-5xl px-4 pb-16 pt-10 sm:px-6">{children}</div>
    </div>
  )
}
