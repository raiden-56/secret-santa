import Link from 'next/link'
import { cn } from '@/lib/cn'

export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden>
      <rect width="64" height="64" rx="16" fill="#164B38" />
      <rect x="14" y="28" width="36" height="24" rx="3" fill="#A83245" />
      <rect x="11" y="21" width="42" height="9" rx="2.5" fill="#C23B51" />
      <rect x="29" y="21" width="6" height="31" fill="#D8B56D" />
      <path d="M32 21c-3-7-12-9-12-3 0 3 6 3 12 3zM32 21c3-7 12-9 12-3 0 3-6 3-12 3z" fill="none" stroke="#D8B56D" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  )
}

export function Logo({ href = '/', className, light }: { href?: string; className?: string; light?: boolean }) {
  return (
    <Link href={href} className={cn('flex items-center gap-2.5 rounded-xl', className)} aria-label="Secret Santa home">
      <LogoMark />
      <span className={cn('font-display text-xl font-semibold tracking-tight', light ? 'text-ivory' : 'text-ink')}>
        Secret <span className={light ? 'text-gold-300' : 'text-cranberry-600 dark:text-cranberry-200'}>Santa</span>
      </span>
    </Link>
  )
}
