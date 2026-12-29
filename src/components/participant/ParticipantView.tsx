'use client'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { CalendarDays, Eye, EyeOff, Gift, Lightbulb, ListChecks, MapPin, MessageCircleHeart, Plus, ScrollText, Send, UserCheck, Users, Wallet } from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Textarea } from '@/components/ui/Field'
import { toast } from '@/components/ui/toast'
import { GiftBox, type GiftState } from '@/components/animations/GiftBox'
import { Countdown } from '@/components/animations/Countdown'
import { celebrate } from '@/components/animations/celebrate'
import { formatBudget, formatDate } from '@/lib/format'
import { cn } from '@/lib/cn'
import { useAction } from '@/lib/useAction'
import { addWishAction, deleteWishAction, linkAccountAction, revealMineAction, sendMessageAction, toggleReservationAction, updateWishAction } from '@/server/actions'
import type { ParticipantAccess, ParticipantView as View } from '@/server/services'
import { WishCard, type WishData } from './WishCard'
import { WishItemModal } from './WishItemModal'

const PRIORITY_ORDER: Record<string, number> = { high: 0, medium: 1, low: 2 }

const IDEAS = [
  { max: 15, ideas: ['A cosy mug and hot chocolate', 'Festive socks', 'A small potted plant', 'Gourmet chocolates'] },
  { max: 60, ideas: ['A paperback by an author they love', 'Scented candle set', 'A board or card game', 'Desk organiser'] },
  { max: Infinity, ideas: ['Wireless charger or earbuds case', 'Experience voucher (class, café, cinema)', 'Quality scarf or gloves', 'Coffee or tea gift set'] },
]
function budgetIdeas(max: number, currency: string) {
  const factor = currency === 'INR' ? 1 / 85 : currency === 'JPY' ? 1 / 150 : 1
  return (IDEAS.find((t) => max * factor <= t.max) ?? IDEAS[2]).ideas
}

type Phase = 'intro' | 'shaking' | 'open' | 'card'

export function ParticipantView({ view, access }: { view: View; access: ParticipantAccess }) {
  const { event, me } = view
  const firstName = me.name.split(' ')[0]
  return (
    <div>
      <p className="text-center text-sm font-semibold text-gold-300">{event.name}</p>
      {!view.drawn ? <Waiting view={view} firstName={firstName} /> : <RevealSection view={view} access={access} firstName={firstName} />}

      {view.revealed && view.recipient && <GifteeThread view={view} access={access} />}
      {view.santa.exists && <SantaThread view={view} access={access} />}

      <MyWishlist view={view} access={access} />
      <EventInfo view={view} />
      {view.canLinkAccount && 'token' in access && <LinkAccount token={access.token} name={me.name} />}
    </div>
  )
}

/** For someone who is signed in but came here with their personal link. */
function LinkAccount({ token, name }: { token: string; name: string }) {
  const { run, pending } = useAction()
  const [asking, setAsking] = useState(false)
  return (
    <section className="mt-4 flex flex-col gap-4 rounded-3xl bg-white/8 p-5 ring-1 ring-white/15 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-semibold">Keep this in your account</p>
        <p className="mt-1 text-sm text-ivory/70">You’re signed in. Add this Secret Santa to your account and you won’t need the link to find it.</p>
      </div>
      <Button variant="gold" className="shrink-0" icon={<UserCheck className="size-4" />} onClick={() => setAsking(true)}>
        Add to my account
      </Button>
      <ConfirmDialog
        open={asking}
        title={`Are you ${name}?`}
        description="Only do this with your own link. The name can be added to one account."
        confirmLabel="Yes, that’s me"
        tone="festive"
        loading={pending === 'link'}
        onClose={() => setAsking(false)}
        onConfirm={async () => {
          await run('link', () => linkAccountAction(token), { success: 'Added to your account' })
          setAsking(false)
        }}
      />
    </section>
  )
}

function Waiting({ view, firstName }: { view: View; firstName: string }) {
  return (
    <section className="flex flex-col items-center text-center">
      <h1 className="mt-2 text-4xl font-semibold sm:text-5xl">You’re in, {firstName}! 🎄</h1>
      <p className="mt-3 max-w-md text-ivory/75">
        {view.organizer} hasn’t drawn names yet. Come back here after the draw to unwrap who you’re buying for. Meanwhile, add a few gift ideas so your Secret Santa knows what you like.
      </p>
      <div className="mt-6">
        <GiftBox size={200} />
      </div>
      <p className="mt-2 flex items-center gap-2 text-sm text-ivory/70">
        <Users className="size-4" aria-hidden /> {view.peopleCount} {view.peopleCount === 1 ? 'person' : 'people'} in this Secret Santa
      </p>
    </section>
  )
}

function RevealSection({ view, access, firstName }: { view: View; access: ParticipantAccess; firstName: string }) {
  const router = useRouter()
  const { event } = view
  const [phase, setPhase] = useState<Phase>(view.revealed ? 'card' : 'intro')
  const [name, setName] = useState<string | null>(view.recipient?.name ?? null)
  const [hidden, setHidden] = useState(false)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(() => {
    const list = timers.current
    return () => {
      list.forEach(clearTimeout)
    }
  }, [])
  useEffect(() => {
    if (view.recipient?.name) setName(view.recipient.name)
  }, [view.recipient?.name])

  const giftState: GiftState = phase === 'intro' ? 'idle' : phase === 'shaking' ? 'shaking' : 'open'

  const reveal = async () => {
    if (phase !== 'intro') return
    setPhase('shaking')
    const started = Date.now()
    const res = await revealMineAction(access).catch(() => null)
    if (!res || !res.ok) {
      setPhase('intro')
      toast.error(res && !res.ok ? res.error : 'Couldn’t reach the server. Try again.')
      return
    }
    setName(res.data.recipientName)
    const wait = Math.max(0, 950 - (Date.now() - started))
    timers.current.push(
      setTimeout(() => {
        setPhase('open')
        celebrate('burst')
        router.refresh()
        timers.current.push(setTimeout(() => setPhase('card'), 750))
      }, wait),
    )
  }

  return (
    <AnimatePresence mode="wait">
      {phase !== 'card' ? (
        <motion.section key="intro" exit={{ opacity: 0, y: -20 }} className="flex flex-col items-center text-center">
          <h1 className="mt-2 text-4xl font-semibold sm:text-5xl">Your Secret Santa mission is ready!</h1>
          <p className="mt-3 max-w-md text-ivory/75">Hi {firstName}! Make sure nobody is peeking over your shoulder, then unwrap your gift.</p>
          <button type="button" onClick={reveal} aria-label="Open your gift" className="relative mt-6 rounded-full outline-offset-8" disabled={phase !== 'intro'}>
            <motion.div aria-hidden className="absolute inset-8 rounded-full bg-gold-300/30 blur-3xl" animate={{ opacity: [0.4, 0.8, 0.4] }} transition={{ duration: 2.4, repeat: Infinity }} />
            <GiftBox state={giftState} size={260} />
          </button>
          <motion.div animate={phase === 'intro' ? { scale: [1, 1.04, 1] } : { scale: 1 }} transition={{ duration: 1.8, repeat: Infinity }} className="mt-4">
            <Button variant="gold" size="lg" onClick={reveal} loading={phase !== 'intro'} icon={<Gift className="size-5" />}>
              {phase === 'intro' ? 'Reveal My Person' : 'Unwrapping…'}
            </Button>
          </motion.div>
        </motion.section>
      ) : (
        <motion.section key="card" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center">
          <div className="relative -mb-6">
            <GiftBox state="open" size={170} />
          </div>
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 170, damping: 18, delay: 0.15 }}
            className="relative w-full max-w-md rounded-[32px] bg-ivory p-7 text-center text-[#252B27] shadow-[0_30px_80px_-30px_rgba(0,0,0,0.7)]"
          >
            <div className="absolute inset-x-8 -top-px h-1 rounded-b-full bg-gradient-to-r from-cranberry-600 via-gold-400 to-pine-600" aria-hidden />
            <p className="text-sm font-semibold text-cranberry-600">You’re the Secret Santa for…</p>
            <div className="mt-4 flex justify-center">
              <motion.div initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', delay: 0.35, stiffness: 240, damping: 14 }}>
                <Avatar name={name ?? '?'} size={88} className="ring-4 ring-gold-300" />
              </motion.div>
            </div>
            <AnimatePresence mode="wait" initial={false}>
              <motion.h2
                key={hidden ? 'h' : 'v'}
                initial={{ opacity: 0, filter: 'blur(8px)' }}
                animate={{ opacity: 1, filter: 'blur(0px)' }}
                exit={{ opacity: 0, filter: 'blur(8px)' }}
                transition={{ delay: hidden ? 0 : 0.45 }}
                className="mt-4 font-display text-4xl font-semibold text-pine-700 sm:text-5xl"
              >
                {hidden ? '• • • • •' : name}
              </motion.h2>
            </AnimatePresence>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }} className="mt-4 inline-flex items-center gap-2 rounded-full bg-cranberry-50 px-4 py-1.5 text-sm font-semibold text-cranberry-700">
              🤫 Keep it Secret!
            </motion.p>
            <div className="mt-6 grid grid-cols-2 gap-3 text-left">
              <div className="rounded-2xl bg-[#F4EFE4] p-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#827F77]">
                  <Wallet className="size-3.5" /> Budget
                </p>
                <p className="mt-1 text-sm font-semibold">{formatBudget(event.budgetMin, event.budgetMax, event.currency)}</p>
              </div>
              <div className="rounded-2xl bg-[#F4EFE4] p-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#827F77]">
                  <CalendarDays className="size-3.5" /> Gift exchange
                </p>
                <p className="mt-1 text-sm font-semibold">{formatDate(event.exchangeDate ?? undefined, 'EEE d MMM')}</p>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Button size="sm" variant="ghost" className="text-[#252B27] hover:bg-black/5" icon={hidden ? <Eye className="size-4" /> : <EyeOff className="size-4" />} onClick={() => setHidden((h) => !h)}>
                {hidden ? 'Show name' : 'Hide name'}
              </Button>
              <Button size="sm" variant="ghost" className="text-[#252B27] hover:bg-black/5" onClick={() => setPhase('intro')}>
                Wrap it up again
              </Button>
            </div>
          </motion.div>
          {view.recipient && <GifteeWishlist view={view} access={access} />}
        </motion.section>
      )}
    </AnimatePresence>
  )
}

function GifteeWishlist({ view, access }: { view: View; access: ParticipantAccess }) {
  const recipient = view.recipient!
  const { run, pending } = useAction()
  const wishes = [...recipient.wishlist].sort((a, b) => (PRIORITY_ORDER[a.priority] ?? 1) - (PRIORITY_ORDER[b.priority] ?? 1))
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }} className="mt-12 w-full">
      <h2 className="flex items-center gap-2 text-2xl font-semibold">
        <ListChecks className="size-6 text-gold-300" /> {recipient.name}’s wishlist
      </h2>
      <p className="mt-1 text-sm text-ivory/70">Tap “I’ll get this” so nobody else buys the same thing. {recipient.name} will never see it.</p>
      {wishes.length ? (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {wishes.map((item) => (
            <WishCard
              key={item.id}
              item={item}
              currency={view.event.currency}
              reservation={{ state: item.reserved, busy: pending === item.id, onToggle: () => run(item.id, () => toggleReservationAction(access, item.id)) }}
            />
          ))}
        </div>
      ) : (
        <div className="mt-5 rounded-3xl bg-white/8 p-6 ring-1 ring-white/15">
          <p className="flex items-center gap-2 font-semibold">
            <Lightbulb className="size-5 text-gold-300" /> No wishlist yet. A few ideas within budget:
          </p>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {budgetIdeas(view.event.budgetMax, view.event.currency).map((idea) => (
              <li key={idea} className="rounded-2xl bg-white/8 px-4 py-3 text-sm">
                🎁 {idea}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-ivory/60">Their list updates here as soon as they add ideas. You can also ask them anonymously below.</p>
        </div>
      )}
    </motion.div>
  )
}

function Thread({ title, subtitle, messages, placeholder, onSend, empty, theirLabel }: { title: string; subtitle: string; messages: View['santa']['thread']; placeholder: string; onSend: (body: string) => Promise<boolean>; empty: string; theirLabel: string }) {
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <section className="mt-12 rounded-3xl bg-white/8 p-5 ring-1 ring-white/15 sm:p-6">
      <h2 className="flex items-center gap-2 text-xl font-semibold">
        <MessageCircleHeart className="size-5 text-gold-300" /> {title}
      </h2>
      <p className="mt-1 text-sm text-ivory/70">{subtitle}</p>
      <div className="mt-4 space-y-2">
        {messages.length === 0 && <p className="text-sm text-ivory/60">{empty}</p>}
        {messages.map((m) => (
          <div key={m.id} className={cn('flex', m.mine ? 'justify-end' : 'justify-start')}>
            <div className={cn('max-w-[85%] rounded-2xl px-4 py-2.5 text-sm', m.mine ? 'rounded-br-md bg-gold-400 text-pine-900' : 'rounded-bl-md bg-ivory text-[#252B27]')}>
              {!m.mine && <p className="mb-0.5 text-xs font-semibold text-cranberry-600">{theirLabel}</p>}
              <p className="whitespace-pre-line">{m.body}</p>
            </div>
          </div>
        ))}
      </div>
      <form
        className="mt-4 flex items-end gap-2"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!body.trim()) return
          setBusy(true)
          const ok = await onSend(body)
          setBusy(false)
          if (ok) setBody('')
        }}
      >
        <Textarea rows={2} value={body} onChange={(e) => setBody(e.target.value)} placeholder={placeholder} maxLength={800} className="bg-white/95 text-[#252B27]" aria-label={placeholder} />
        <Button type="submit" variant="gold" loading={busy} icon={<Send className="size-4" />} aria-label="Send">
          Send
        </Button>
      </form>
    </section>
  )
}

function GifteeThread({ view, access }: { view: View; access: ParticipantAccess }) {
  const { run } = useAction()
  const name = view.recipient!.name
  return (
    <Thread
      title={`Ask ${name} anonymously`}
      subtitle={`Not sure about a size or a favourite colour? ${name} sees “Your Secret Santa”, never your name.`}
      messages={view.giftee.thread}
      empty="No messages yet."
      placeholder={`Message to ${name}…`}
      theirLabel={name}
      onSend={async (body) => (await run('msg-giftee', () => sendMessageAction(access, 'giftee', body))) !== undefined}
    />
  )
}

function SantaThread({ view, access }: { view: View; access: ParticipantAccess }) {
  const { run } = useAction()
  return (
    <Thread
      title="Messages from your Secret Santa"
      subtitle="Someone is buying for you! They can ask questions here, and you can reply. You won’t find out who it is."
      messages={view.santa.thread}
      empty="Nothing yet. Your Secret Santa may send you a question here."
      placeholder="Reply to your Secret Santa…"
      theirLabel="Your Secret Santa"
      onSend={async (body) => (await run('msg-santa', () => sendMessageAction(access, 'santa', body))) !== undefined}
    />
  )
}

function MyWishlist({ view, access }: { view: View; access: ParticipantAccess }) {
  const { run, pending } = useAction()
  const [editing, setEditing] = useState<WishData | null>(null)
  const [adding, setAdding] = useState(false)
  const [removing, setRemoving] = useState<WishData | null>(null)
  const locked = view.event.phase === 'completed'
  return (
    <section className="mt-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-semibold">
            <Gift className="size-6 text-gold-300" /> My wishlist
          </h2>
          <p className="mt-1 text-sm text-ivory/70">Your Secret Santa sees these ideas. You won’t see if anything has been picked, so the surprise stays a surprise.</p>
        </div>
        {!locked && (
          <Button variant="gold" icon={<Plus className="size-4" />} onClick={() => setAdding(true)}>
            Add an idea
          </Button>
        )}
      </div>
      {view.myWishes.length ? (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {view.myWishes.map((w) => (
            <WishCard key={w.id} item={w} currency={view.event.currency} onEdit={locked ? undefined : () => setEditing(w)} onRemove={locked ? undefined : () => setRemoving(w)} />
          ))}
        </div>
      ) : (
        <p className="mt-5 rounded-3xl bg-white/8 p-6 text-sm text-ivory/75 ring-1 ring-white/15">No ideas yet. Add two or three — a link and a rough price make it easy for your Santa.</p>
      )}
      <WishItemModal
        open={adding || !!editing}
        item={editing}
        currency={view.event.currency}
        saving={pending === 'wish'}
        onClose={() => {
          setAdding(false)
          setEditing(null)
        }}
        onSave={async (v) => {
          const ok = await run('wish', () => (editing ? updateWishAction(access, editing.id, v) : addWishAction(access, v)), { success: editing ? 'Saved' : 'Added to your wishlist' })
          if (ok !== undefined) {
            setAdding(false)
            setEditing(null)
          }
        }}
      />
      <ConfirmDialog
        open={!!removing}
        title="Remove this idea?"
        description={removing?.title}
        confirmLabel="Remove"
        tone="danger"
        loading={pending === 'rm'}
        onClose={() => setRemoving(null)}
        onConfirm={async () => {
          if (!removing) return
          await run('rm', () => deleteWishAction(access, removing.id))
          setRemoving(null)
        }}
      />
    </section>
  )
}

function EventInfo({ view }: { view: View }) {
  const { event } = view
  return (
    <section className="mt-12 grid gap-4 sm:grid-cols-2">
      <div className="rounded-3xl bg-white/8 p-5 ring-1 ring-white/15">
        <p className="text-sm font-semibold text-gold-300">Countdown to the exchange</p>
        <div className="mt-3">{event.exchangeDate ? <Countdown date={event.exchangeDate} dark /> : <p className="text-ivory/70">The organiser hasn’t set a date yet.</p>}</div>
      </div>
      <div className="space-y-3 rounded-3xl bg-white/8 p-5 text-sm ring-1 ring-white/15">
        <p className="text-sm font-semibold text-gold-300">The details</p>
        <p className="flex items-center gap-2">
          <Wallet className="size-4 text-ivory/60" aria-hidden /> {formatBudget(event.budgetMin, event.budgetMax, event.currency)}
        </p>
        <p className="flex items-center gap-2">
          <CalendarDays className="size-4 text-ivory/60" aria-hidden /> {formatDate(event.exchangeDate ?? undefined)}
        </p>
        {event.location && (
          <p className="flex items-center gap-2">
            <MapPin className="size-4 text-ivory/60" aria-hidden /> {event.location}
          </p>
        )}
        {event.instructions && (
          <p className="flex items-start gap-2 whitespace-pre-line">
            <ScrollText className="mt-0.5 size-4 shrink-0 text-ivory/60" aria-hidden /> {event.instructions}
          </p>
        )}
        <p className="text-ivory/60">Organised by {view.organizer}</p>
      </div>
    </section>
  )
}
