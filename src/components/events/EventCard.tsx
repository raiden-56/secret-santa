import Link from 'next/link'
import { CalendarDays, Users, Wallet } from 'lucide-react'
import { StatusBadge } from '@/components/ui/Badge'
import { formatBudget, formatDate } from '@/lib/format'
import { RelativeDays } from '@/components/events/RelativeDays'
import type { EventStatus } from '@/lib/types'

export function EventCard({ href, name, status, exchangeDate, budgetMin, budgetMax, currency, meta }: { href: string; name: string; status: EventStatus; exchangeDate: string | null; budgetMin: number; budgetMax: number; currency: string; meta?: string }) {
  return (
    <Link href={href} className="card group block p-5 transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-lift">
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 text-lg font-semibold group-hover:text-pine-ink">{name}</h3>
        <StatusBadge status={status} />
      </div>
      <dl className="mt-4 grid gap-2 text-sm text-muted">
        <div className="flex items-center gap-2">
          <CalendarDays className="size-4" aria-hidden />
          <dt className="sr-only">Date</dt>
          <dd>
            {formatDate(exchangeDate ?? undefined, 'd MMM yyyy')}
            {exchangeDate && <RelativeDays iso={exchangeDate} className="ml-1.5 text-ink/70" />}
          </dd>
        </div>
        <div className="flex items-center gap-2">
          <Wallet className="size-4" aria-hidden />
          <dt className="sr-only">Budget</dt>
          <dd>{formatBudget(budgetMin, budgetMax, currency)}</dd>
        </div>
        {meta && (
          <div className="flex items-center gap-2">
            <Users className="size-4" aria-hidden />
            <dt className="sr-only">People</dt>
            <dd>{meta}</dd>
          </div>
        )}
      </dl>
    </Link>
  )
}
