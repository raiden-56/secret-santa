'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { CalendarHeart, Gift, LogOut, Menu, Plus, UserRound, X } from 'lucide-react'
import { Logo } from './Logo'
import { ThemeToggle } from './ThemeToggle'
import { ButtonLink, IconButton } from '@/components/ui/Button'
import { Avatar } from '@/components/ui/Avatar'
import { authClient } from '@/lib/auth-client'
import { cn } from '@/lib/cn'

export interface HeaderUser {
  id: string
  name: string
  email: string
}

export function Header({ user }: { user: HeaderUser | null }) {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    setOpen(false)
  }, [pathname])
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 8)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  const signOut = async () => {
    await authClient.signOut()
    router.push('/')
    router.refresh()
  }

  const nav = user
    ? [
        { href: '/dashboard', label: 'My events', icon: CalendarHeart },
        { href: '/account', label: 'Account', icon: UserRound },
      ]
    : [
        { href: '/#how', label: 'How it works', icon: Gift },
        { href: '/#faq', label: 'FAQ', icon: CalendarHeart },
      ]

  return (
    <header className={cn('no-print sticky top-0 z-40 transition-[background-color,border-color] duration-300', scrolled ? 'border-b border-line bg-canvas/85 backdrop-blur-md' : 'border-b border-transparent')}>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo href={user ? '/dashboard' : '/'} />
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={cn('rounded-xl px-3.5 py-2 text-[15px] font-semibold transition-colors', pathname === n.href ? 'bg-pine-50 text-pine-ink dark:bg-pine-700/25' : 'text-muted hover:text-ink')}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          {user ? (
            <>
              <ButtonLink href="/events/new" size="sm" variant="festive" className="ml-1 hidden sm:inline-flex" icon={<Plus className="size-4" />}>
                New event
              </ButtonLink>
              <Link href="/account" className="ml-1 hidden rounded-full md:inline-flex" title={user.name}>
                <Avatar name={user.name} seed={user.id} size={36} />
              </Link>
            </>
          ) : (
            <>
              <ButtonLink href="/sign-in" size="sm" variant="ghost" className="hidden sm:inline-flex">
                Sign in
              </ButtonLink>
              <ButtonLink href="/sign-up" size="sm" variant="festive" className="ml-1 hidden sm:inline-flex">
                Get started
              </ButtonLink>
            </>
          )}
          <IconButton label={open ? 'Close menu' : 'Open menu'} className="md:hidden" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </IconButton>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav
            aria-label="Mobile"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-line bg-canvas md:hidden"
          >
            <div className="flex flex-col gap-1 px-4 py-3">
              {nav.map((n) => (
                <Link key={n.href} href={n.href} className="flex items-center gap-3 rounded-xl px-3 py-3 text-base font-semibold text-ink hover:bg-surface-2">
                  <n.icon className="size-5" aria-hidden />
                  {n.label}
                </Link>
              ))}
              {user ? (
                <>
                  <button type="button" onClick={signOut} className="flex items-center gap-3 rounded-xl px-3 py-3 text-left text-base font-semibold text-ink hover:bg-surface-2">
                    <LogOut className="size-5" aria-hidden /> Sign out
                  </button>
                  <ButtonLink href="/events/new" variant="festive" className="mt-2" icon={<Gift className="size-4" />}>
                    Create a Secret Santa
                  </ButtonLink>
                </>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <ButtonLink href="/sign-in" variant="secondary">
                    Sign in
                  </ButtonLink>
                  <ButtonLink href="/sign-up" variant="festive">
                    Get started
                  </ButtonLink>
                </div>
              )}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}
