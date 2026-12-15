import Link from 'next/link'
import { Logo } from './Logo'

export function Footer() {
  return (
    <footer className="no-print mt-24 border-t border-line bg-surface/50">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-muted">Draw names fairly, share wishes and keep every gift a surprise.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-muted">
          <Link href="/#how" className="hover:text-ink">How it works</Link>
          <Link href="/#faq" className="hover:text-ink">FAQ</Link>
          <Link href="/privacy" className="hover:text-ink">Privacy</Link>
          <Link href="/dashboard" className="hover:text-ink">My events</Link>
        </nav>
      </div>
      <div className="border-t border-line py-5 text-center text-xs text-muted">Made with festive cheer · Even the organiser can’t see who has whom</div>
    </footer>
  )
}
