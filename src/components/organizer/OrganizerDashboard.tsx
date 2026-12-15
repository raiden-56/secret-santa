'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { CalendarDays, Gift, ListChecks, MapPin, Settings2, Shuffle, Sparkles, Users, Wallet } from 'lucide-react'
import { StatusBadge } from '@/components/ui/Badge'
import { ButtonLink } from '@/components/ui/Button'
import { Tabs } from '@/components/ui/Tabs'
import { Countdown } from '@/components/animations/Countdown'
import { CelebrationOverlay } from '@/components/animations/CelebrationOverlay'
import { formatBudget, formatDate } from '@/lib/format'
import type { getOrganizerEvent } from '@/server/services'
import { InviteCard } from './InviteCard'
import { PeopleTab } from './PeopleTab'
import { RulesTab } from './RulesTab'
import { DrawTab } from './DrawTab'
import { SettingsTab } from './SettingsTab'

export type OrganizerData = Awaited<ReturnType<typeof getOrganizerEvent>>
type TabId = 'people' | 'rules' | 'draw' | 'settings'

function Stat({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="card p-4">
      <p className="text-xs font-semibold text-muted">{label}</p>
      <p className="mt-1 font-display text-3xl font-semibold">{value}</p>
      {sub && <p className="text-xs text-muted">{sub}</p>}
    </div>
  )
}

export function OrganizerDashboard({ data, origin, emailOn, justCreated }: { data: OrganizerData; origin: string; emailOn: boolean; justCreated: boolean }) {
  const router = useRouter()
  const { event, participants } = data
  const drawn = event.phase !== 'open'
  const [tab, setTab] = useState<TabId>(drawn ? 'draw' : 'people')
  const [welcome, setWelcome] = useState(justCreated)
  const me = participants.find((p) => p.isMe)
  const joined = participants.filter((p) => p.joined).length
  const withWishes = participants.filter((p) => p.wishCount > 0).length

  useEffect(() => {
    if (justCreated) router.replace(`/events/${event.id}`, { scroll: false })
  }, [justCreated, event.id, router])

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link href="/dashboard" className="text-sm font-semibold text-muted hover:text-ink">
        ← My events
      </Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <StatusBadge status={event.status} />
          <h1 className="mt-2 text-4xl font-semibold">{event.name}</h1>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
            <span className="flex items-center gap-1.5">
              <CalendarDays className="size-4" aria-hidden /> {formatDate(event.exchangeDate ?? undefined)}
            </span>
            <span className="flex items-center gap-1.5">
              <Wallet className="size-4" aria-hidden /> {formatBudget(event.budgetMin, event.budgetMax, event.currency)}
            </span>
            {event.location && (
              <span className="flex items-center gap-1.5">
                <MapPin className="size-4" aria-hidden /> {event.location}
              </span>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {me && (
            <ButtonLink href={`/e/${event.id}`} variant={drawn ? 'festive' : 'secondary'} icon={<Gift className="size-4" />}>
              {drawn ? 'See my match' : 'My wishlist'}
            </ButtonLink>
          )}
          {drawn && (
            <ButtonLink href={`/events/${event.id}/draw-together`} variant="secondary" icon={<Users className="size-4" />}>
              Draw together
            </ButtonLink>
          )}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="People" value={participants.length} sub={participants.length < 3 ? 'Need at least 3' : undefined} />
        <Stat label="Joined" value={`${joined}/${participants.length}`} sub="Signed in or opened their link" />
        <Stat label="Wishlists" value={`${withWishes}/${participants.length}`} sub="Have at least one idea" />
        {drawn ? (
          <Stat label="Seen their match" value={`${data.revealedCount}/${participants.length}`} />
        ) : (
          <div className="card flex flex-col justify-center p-4">
            <p className="text-xs font-semibold text-muted">Gift day</p>
            {event.exchangeDate ? <Countdown date={event.exchangeDate} compact /> : <p className="text-sm text-muted">No date yet</p>}
          </div>
        )}
      </div>

      {!event.archived && event.phase !== 'completed' && (
        <div className="mt-6">
          <InviteCard eventId={event.id} eventName={event.name} inviteUrl={`${origin}/join/${event.inviteCode}`} drawn={drawn} emailOn={emailOn} hasEmails={participants.some((p) => p.email && !p.isMe)} />
        </div>
      )}

      <div className="mt-8">
        <Tabs<TabId>
          value={tab}
          onChange={setTab}
          items={[
            { id: 'people', label: 'People', icon: <Users className="size-4" />, count: participants.length },
            { id: 'rules', label: 'Rules', icon: <ListChecks className="size-4" />, count: data.exclusions.length || undefined },
            { id: 'draw', label: 'Draw', icon: <Shuffle className="size-4" /> },
            { id: 'settings', label: 'Settings', icon: <Settings2 className="size-4" /> },
          ]}
        />
        <div className="mt-5">
          {tab === 'people' && <PeopleTab data={data} origin={origin} />}
          {tab === 'rules' && <RulesTab data={data} />}
          {tab === 'draw' && <DrawTab data={data} />}
          {tab === 'settings' && <SettingsTab data={data} />}
        </div>
      </div>

      <CelebrationOverlay
        open={welcome}
        title="Your event is ready!"
        onClose={() => setWelcome(false)}
        actions={
          <button type="button" onClick={() => setWelcome(false)} className="inline-flex h-12 items-center gap-2 rounded-2xl bg-gold-400 px-6 font-semibold text-pine-900 hover:bg-gold-300">
            <Sparkles className="size-4" /> Invite people
          </button>
        }
      >
        Share the invite link, or send each person their own link from the People tab.
      </CelebrationOverlay>
    </div>
  )
}
