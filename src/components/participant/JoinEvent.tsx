'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { CalendarDays, Check, Gift, UserPlus, Wallet } from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import { Button, ButtonLink } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Input } from '@/components/ui/Field'
import { GiftBox } from '@/components/animations/GiftBox'
import { celebrate } from '@/components/animations/celebrate'
import { formatBudget, formatDate } from '@/lib/format'
import { useAction } from '@/lib/useAction'
import { claimSpotAction, selfJoinAction } from '@/server/actions'
import type { getJoinInfo } from '@/server/services'

type Info = NonNullable<Awaited<ReturnType<typeof getJoinInfo>>>

export function JoinEvent({ code, info, user }: { code: string; info: Info; user: { name: string } | null }) {
  const router = useRouter()
  const { run, pending } = useAction()
  const [picked, setPicked] = useState<{ id: string; name: string } | null>(null)
  const [newName, setNewName] = useState(user?.name ?? '')
  const { event } = info
  const back = `/join/${code}`

  const done = (eventId: string) => {
    celebrate('burst')
    router.push(`/e/${eventId}`)
  }

  return (
    <div className="mx-auto max-w-xl">
      <div className="flex flex-col items-center text-center">
        <GiftBox size={150} />
        <p className="mt-4 text-sm font-semibold text-gold-300">{info.organizer} invited you to</p>
        <h1 className="mt-1 text-4xl font-semibold sm:text-5xl">{event.name}</h1>
        {event.description && <p className="mt-3 max-w-md text-ivory/75">{event.description}</p>}
        <div className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm text-ivory/75">
          <span className="flex items-center gap-1.5">
            <CalendarDays className="size-4" aria-hidden /> {formatDate(event.exchangeDate ?? undefined)}
          </span>
          <span className="flex items-center gap-1.5">
            <Wallet className="size-4" aria-hidden /> {formatBudget(event.budgetMin, event.budgetMax, event.currency)}
          </span>
        </div>
      </div>

      {!user ? (
        <div className="mt-8 rounded-3xl bg-white/8 p-6 text-center ring-1 ring-white/15">
          <p className="text-lg font-semibold">Sign in to join</p>
          <p className="mt-1 text-sm text-ivory/75">It takes a few seconds and keeps your match private to you.</p>
          <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
            <ButtonLink href={`/sign-up?next=${encodeURIComponent(back)}`} variant="gold" icon={<Gift className="size-4" />}>
              Create a free account
            </ButtonLink>
            <ButtonLink href={`/sign-in?next=${encodeURIComponent(back)}`} variant="ghost" className="text-ivory hover:bg-white/10">
              I already have one
            </ButtonLink>
          </div>
          <p className="mt-5 text-xs text-ivory/60">Rather not make an account? Ask {info.organizer} for your personal link instead.</p>
        </div>
      ) : (
        <div className="mt-8 rounded-3xl bg-white/8 p-5 ring-1 ring-white/15 sm:p-6">
          {info.openSpots.length > 0 && (
            <>
              <p className="text-lg font-semibold">Which one is you?</p>
              <p className="mt-1 text-sm text-ivory/70">Names that are already in use don’t show up here. If you have a personal link, open that instead.</p>
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                <AnimatePresence initial={false}>
                  {info.openSpots.map((s) => (
                    <motion.li key={s.id} layout exit={{ opacity: 0, scale: 0.9 }}>
                      <button type="button" onClick={() => setPicked(s)} className="flex w-full items-center gap-3 rounded-2xl bg-ivory px-3 py-2.5 text-left text-[#252B27] transition-transform hover:-translate-y-0.5">
                        <Avatar name={s.name} seed={s.id} size={36} />
                        <span className="flex-1 font-semibold">{s.name}</span>
                        <Check className="size-4 text-pine-600 opacity-0 group-hover:opacity-100" aria-hidden />
                      </button>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </>
          )}
          {info.canSelfJoin && (
            <form
              className={info.openSpots.length ? 'mt-6 border-t border-white/15 pt-5' : ''}
              onSubmit={async (e) => {
                e.preventDefault()
                const r = await run('self', () => selfJoinAction(code, newName), { refresh: false })
                if (r) done(r.eventId)
              }}
            >
              <p className="font-semibold">{info.openSpots.length ? 'Not on the list?' : 'Add yourself'}</p>
              <div className="mt-3 flex gap-2">
                <Input value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={60} aria-label="Your name" className="bg-white/95 text-[#252B27]" />
                <Button type="submit" variant="gold" loading={pending === 'self'} icon={<UserPlus className="size-4" />}>
                  Join
                </Button>
              </div>
            </form>
          )}
          {!info.openSpots.length && !info.canSelfJoin && <p className="text-sm text-ivory/75">Every name in this event is in use. If one of them is yours, open your personal link or ask {info.organizer} for it.</p>}
        </div>
      )}

      <ConfirmDialog
        open={!!picked}
        title={`Are you ${picked?.name}?`}
        description="Only pick your own name. Once you join, it disappears from the list for everyone else."
        confirmLabel="Yes, that’s me"
        tone="festive"
        loading={pending === 'claim'}
        onClose={() => setPicked(null)}
        onConfirm={async () => {
          if (!picked) return
          const r = await run('claim', () => claimSpotAction(code, picked.id), { refresh: false })
          setPicked(null)
          if (r) done(r.eventId)
          else router.refresh()
        }}
      />
    </div>
  )
}
