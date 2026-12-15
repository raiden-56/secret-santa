import type { Metadata } from 'next'
import { Gift, Plus } from 'lucide-react'
import { db } from '@/db'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { EventCard } from '@/components/events/EventCard'
import { DemoButton } from '@/components/events/DemoButton'
import { GiftBox } from '@/components/animations/GiftBox'
import { listMyEvents } from '@/server/services'
import { requireUser } from '@/server/session'

export const metadata: Metadata = { title: 'My events' }

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ demo?: string }> }) {
  const user = await requireUser('/dashboard')
  const { demo } = await searchParams
  const { organizing, participating } = await listMyEvents(db, user.id)
  const active = organizing.filter((e) => !e.archived)
  const archived = organizing.filter((e) => e.archived)
  const firstName = user.name.split(' ')[0]

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Hi {firstName} 👋</p>
          <h1 className="mt-1 text-4xl font-semibold">Your Secret Santas</h1>
        </div>
        <ButtonLink href="/events/new" variant="festive" icon={<Plus className="size-4" />}>
          New event
        </ButtonLink>
      </div>

      {demo && <div className="sr-only"><DemoButton auto /></div>}

      {participating.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-semibold">You’re taking part in</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {participating.map((e) => (
              <EventCard key={e.id} href={`/e/${e.id}`} name={e.name} status={e.status === 'ready' ? 'open' : e.status} exchangeDate={e.exchangeDate} budgetMin={e.budgetMin} budgetMax={e.budgetMax} currency={e.currency} meta={`Organised by ${e.organizer}`} />
            ))}
          </div>
        </section>
      )}

      <section className="mt-10">
        <h2 className="text-xl font-semibold">You’re organising</h2>
        {active.length === 0 ? (
          <EmptyState
            className="mt-4"
            art={<GiftBox size={120} />}
            title="No events yet"
            action={
              <>
                <ButtonLink href="/events/new" variant="festive" icon={<Gift className="size-4" />}>
                  Create a Secret Santa
                </ButtonLink>
                <DemoButton />
              </>
            }
          >
            Create your first event, add a few people and share the invite link. Got an invite from someone else? Open their link and you’ll see it here.
          </EmptyState>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {active.map((e) => (
              <EventCard key={e.id} href={`/events/${e.id}`} name={e.name} status={e.status} exchangeDate={e.exchangeDate} budgetMin={e.budgetMin} budgetMax={e.budgetMax} currency={e.currency} meta={`${e.people} people · ${e.joined} joined`} />
            ))}
          </div>
        )}
      </section>

      {archived.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-semibold text-muted">Archived</h2>
          <div className="mt-4 grid gap-4 opacity-80 sm:grid-cols-2 lg:grid-cols-3">
            {archived.map((e) => (
              <EventCard key={e.id} href={`/events/${e.id}`} name={e.name} status={e.status} exchangeDate={e.exchangeDate} budgetMin={e.budgetMin} budgetMax={e.budgetMax} currency={e.currency} meta={`${e.people} people`} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
