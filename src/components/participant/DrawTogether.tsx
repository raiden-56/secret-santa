'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, Eye, Hand, PartyPopper, ShieldAlert, Users } from 'lucide-react'
import { FestiveFrame } from './FestiveFrame'
import { GiftBox, type GiftState } from '@/components/animations/GiftBox'
import { celebrate } from '@/components/animations/celebrate'
import { Avatar } from '@/components/ui/Avatar'
import { Button, ButtonLink } from '@/components/ui/Button'
import { toast } from '@/components/ui/toast'
import { formatBudget } from '@/lib/format'
import { secureShuffle } from '@/lib/random'
import { revealInPersonAction } from '@/server/actions'
import type { getDrawTogether } from '@/server/services'

type Data = Awaited<ReturnType<typeof getDrawTogether>>
type Participant = Data['people'][number]

const BOX_COLORS = [
  { body: '#A83245', lid: '#C23B51', ribbon: '#D8B56D' },
  { body: '#164B38', lid: '#2A6B50', ribbon: '#D8B56D' },
  { body: '#D8B56D', lid: '#E5C98E', ribbon: '#A83245' },
  { body: '#FAF7F0', lid: '#EFE6D4', ribbon: '#A83245' },
  { body: '#7A2A38', lid: '#93354A', ribbon: '#E5C98E' },
  { body: '#2F6B55', lid: '#3E8569', ribbon: '#FAF7F0' },
]

type Stage = { kind: 'pick' } | { kind: 'confirm'; giver: Participant } | { kind: 'gifts'; giver: Participant } | { kind: 'reveal'; giver: Participant; box: number }

export function DrawTogether({ data }: { data: Data }) {
  const router = useRouter()
  const { event } = data
  const [stage, setStage] = useState<Stage>({ kind: 'pick' })
  const [giftState, setGiftState] = useState<GiftState>('idle')
  const [hidden, setHidden] = useState(false)
  const [recipient, setRecipient] = useState<string | null>(null)
  const [doneIds, setDoneIds] = useState<Set<string>>(() => new Set(data.people.filter((p) => p.revealed).map((p) => p.id)))
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => {
    return () => clearTimeout(timer.current)
  }, [])

  // Names leave the list once drawn, so nobody can pick (or be shown) twice.
  const remaining = useMemo(() => data.people.filter((p) => !doneIds.has(p.id)), [data.people, doneIds])
  // Each session lays the remaining boxes out in a fresh random order.
  const boxOrder = useMemo(() => secureShuffle(remaining.map((_, i) => i)), [remaining])

  if (!data.drawn) {
    return (
      <FestiveFrame>
        <div className="mx-auto mt-10 max-w-md text-center">
          <GiftBox size={140} float={false} />
          <h1 className="mt-4 text-3xl font-semibold">Draw names first</h1>
          <p className="mt-2 text-ivory/70">“Draw together” reveals a draw that has already been made.</p>
          <ButtonLink href={`/events/${event.id}`} variant="gold" className="mt-6">
            Back to the event
          </ButtonLink>
        </div>
      </FestiveFrame>
    )
  }

  const total = data.people.length
  const done = total - remaining.length

  const openBox = async (giver: Participant, box: number) => {
    setStage({ kind: 'reveal', giver, box })
    setGiftState('shaking')
    setHidden(false)
    setRecipient(null)
    const started = Date.now()
    const res = await revealInPersonAction(event.id, giver.id).catch(() => null)
    if (!res || !res.ok) {
      toast.error(res && !res.ok ? res.error : 'Couldn’t reach the server. Try again.')
      setGiftState('idle')
      setStage({ kind: 'pick' })
      if (res && !res.ok) setDoneIds((d) => new Set(d).add(giver.id))
      return
    }
    setRecipient(res.data.recipientName)
    timer.current = setTimeout(() => {
      setGiftState('open')
      celebrate('burst')
    }, Math.max(0, 950 - (Date.now() - started)))
  }

  const finishTurn = (giver: Participant) => {
    setDoneIds((d) => new Set(d).add(giver.id))
    setRecipient(null)
    router.refresh()
    setGiftState('idle')
    setStage({ kind: 'pick' })
    if (remaining.length === 1) setTimeout(() => celebrate('cannons'), 300)
  }

  return (
    <FestiveFrame>
      <Link href={`/events/${event.id}`} className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-ivory/80 hover:bg-white/10">
        <ArrowLeft className="size-4" /> Back to the event
      </Link>
      <div className="pt-4">
        <div className="flex flex-col items-center text-center">
          <p className="text-sm font-semibold text-gold-300">{event.name} · Draw together</p>
          <div className="mt-3 w-full max-w-sm">
            <div className="flex justify-between text-xs text-ivory/70">
              <span>
                {done} of {total} have drawn
              </span>
              <span>{remaining.length} gifts left</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-gold-400 transition-[width] duration-700 ease-out" style={{ width: `${(done / total) * 100}%` }} />
            </div>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {stage.kind === 'pick' && remaining.length > 0 && (
            <motion.section key="pick" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="mt-10 text-center">
              <h1 className="text-4xl font-semibold sm:text-5xl">Who’s drawing?</h1>
              <p className="mt-2 text-ivory/70">Tap your name. Once you’ve seen your match, your name leaves the list. People who already looked on their own phone aren’t shown.</p>
              <ul className="mx-auto mt-8 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                <AnimatePresence>
                  {remaining.map((p) => (
                    <motion.li key={p.id} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6, transition: { duration: 0.3 } }}>
                      <button
                        type="button"
                        onClick={() => setStage({ kind: 'confirm', giver: p })}
                        className="flex w-full flex-col items-center gap-2 rounded-3xl bg-white/8 px-3 py-5 ring-1 ring-white/15 transition hover:-translate-y-1 hover:bg-white/14 hover:ring-gold-300/60"
                      >
                        <Avatar name={p.name} seed={p.id} size={52} className="ring-white/20" />
                        <span className="line-clamp-2 font-semibold">{p.name}</span>
                      </button>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </motion.section>
          )}

          {stage.kind === 'pick' && remaining.length === 0 && (
            <motion.section key="all" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="mt-12 flex flex-col items-center text-center">
              <GiftBox state="open" size={200} />
              <h1 className="mt-6 text-4xl font-semibold text-gold-300">Everyone has drawn! 🎄</h1>
              <p className="mt-2 max-w-md text-ivory/75">
                Shhh — keep your match to yourself. Gift budget: {formatBudget(event.budgetMin, event.budgetMax, event.currency)}.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <ButtonLink href={`/events/${event.id}`} variant="gold" icon={<PartyPopper className="size-4" />}>
                  Back to the event
                </ButtonLink>
              </div>
            </motion.section>
          )}

          {stage.kind === 'confirm' && (
            <motion.section key="confirm" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="mx-auto mt-12 max-w-md text-center">
              <Avatar name={stage.giver.name} seed={stage.giver.id} size={84} className="ring-4 ring-gold-300/50" />
              <h1 className="mt-5 text-3xl font-semibold">Are you {stage.giver.name}?</h1>
              <p className="mt-2 inline-flex items-center gap-2 text-ivory/75">
                <ShieldAlert className="size-4 text-gold-300" /> Make sure nobody else can see the screen.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
                <Button variant="gold" size="lg" icon={<Hand className="size-5" />} onClick={() => setStage({ kind: 'gifts', giver: stage.giver })}>
                  Yes, that’s me
                </Button>
                <Button variant="ghost" size="lg" className="text-ivory hover:bg-white/10" onClick={() => setStage({ kind: 'pick' })}>
                  Not me
                </Button>
              </div>
            </motion.section>
          )}

          {stage.kind === 'gifts' && (
            <motion.section key="gifts" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-10 text-center">
              <h1 className="text-3xl font-semibold sm:text-4xl">Pick a gift, {stage.giver.name.split(' ')[0]}</h1>
              <p className="mt-2 text-ivory/70">Any one — each holds a different name, and nobody gets yourself.</p>
              <div className="mx-auto mt-8 flex max-w-3xl flex-wrap justify-center gap-4 sm:gap-6">
                {boxOrder.map((n, i) => {
                  const c = BOX_COLORS[n % BOX_COLORS.length]
                  return (
                    <motion.button
                      key={n}
                      type="button"
                      aria-label={`Gift ${i + 1}`}
                      initial={{ opacity: 0, y: 20, rotate: -4 }}
                      animate={{ opacity: 1, y: 0, rotate: 0 }}
                      transition={{ delay: i * 0.05 }}
                      whileHover={{ y: -8, rotate: i % 2 ? 3 : -3 }}
                      whileTap={{ scale: 0.94 }}
                      onClick={() => openBox(stage.giver, n)}
                      className="rounded-3xl p-1"
                    >
                      <GiftBox size={remaining.length > 8 ? 92 : 118} float={false} {...c} />
                    </motion.button>
                  )
                })}
              </div>
            </motion.section>
          )}

          {stage.kind === 'reveal' && (
            <motion.section key="reveal" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-8 flex flex-col items-center text-center">
              <motion.div layoutId={`box-${stage.box}`}>
                <GiftBox state={giftState} size={220} {...BOX_COLORS[stage.box % BOX_COLORS.length]} />
              </motion.div>
              <div className="min-h-[220px]">
                <AnimatePresence>
                  {giftState === 'open' && (
                    <motion.div initial={{ opacity: 0, y: 20, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 0.3, type: 'spring', stiffness: 180, damping: 16 }} className="mt-2">
                      <p className="text-ivory/75">{stage.giver.name}, you’re the Secret Santa for</p>
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.p key={hidden ? 'h' : 'v'} initial={{ opacity: 0, filter: 'blur(8px)' }} animate={{ opacity: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, filter: 'blur(8px)' }} className="mt-2 font-display text-5xl font-semibold text-gold-300">
                          {hidden ? '• • • • •' : recipient}
                        </motion.p>
                      </AnimatePresence>
                      <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-cranberry-600 px-4 py-1.5 text-sm font-semibold">🤫 Keep it Secret!</p>
                      <div className="mt-8 flex flex-wrap justify-center gap-3">
                        <Button variant="gold" size="lg" icon={<Users className="size-5" />} onClick={() => finishTurn(stage.giver)}>
                          Got it — pass the phone
                        </Button>
                        <Button variant="ghost" className="text-ivory hover:bg-white/10" icon={<Eye className="size-4" />} onClick={() => setHidden((h) => !h)}>
                          {hidden ? 'Show again' : 'Hide name'}
                        </Button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    </FestiveFrame>
  )
}
