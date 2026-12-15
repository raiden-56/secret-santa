'use client'
import { useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  Gift,
  HeartHandshake,
  Link2,
  ListChecks,
  Lock,
  MessageCircle,
  ShieldCheck,
  Shuffle,
  Smartphone,
  Sparkles as SparklesIcon,
  UserPlus,
  Users,
  WifiOff,
} from 'lucide-react'
import { ButtonLink } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { AvatarStack, Avatar } from '@/components/ui/Avatar'
import { HeroIllustration, HollySprig, OrnamentGarland } from '@/components/animations/HeroIllustration'
import { Snowfall } from '@/components/animations/Snowfall'
import { GiftBox, type GiftState } from '@/components/animations/GiftBox'
import { Sparkles } from '@/components/animations/Sparkles'
import { Reveal } from '@/components/animations/PageTransition'
import { celebrate } from '@/components/animations/celebrate'

const STEPS = [
  { icon: CalendarDays, title: 'Create your event', text: 'Sign up, name it, set the date and a gift budget everyone can live with.' },
  { icon: UserPlus, title: 'Add your people', text: 'Add names yourself or share one invite link. People pick their own name, and each name can only be taken once.' },
  { icon: Shuffle, title: 'Draw names fairly', text: 'Set who shouldn’t draw whom. We do the maths, securely and instantly.' },
  { icon: Gift, title: 'Reveal & give', text: 'Everyone opens the app and unwraps who they’re gifting. Only they can see it.' },
]

const FEATURES = [
  { icon: ShieldCheck, title: 'Smart exclusions', text: 'Keep couples apart, skip last year’s pairs, and get a clear explanation if the rules can’t work.' },
  { icon: Link2, title: 'Truly private matches', text: 'Pairs are stored on the server and each person only ever receives their own. Not even the organiser can see who has whom.' },
  { icon: ListChecks, title: 'Wishlists that help', text: 'Gift ideas with links and prices. Your Santa can mark an item as taken — you’ll never see it, so the surprise stays.' },
  { icon: MessageCircle, title: 'Share on WhatsApp', text: 'Send invites in one tap with a properly formatted message, or use your phone’s share sheet.' },
  { icon: Users, title: 'Draw together', text: 'In the same room? Pass one phone around. Each name disappears once it’s been drawn.' },
  { icon: WifiOff, title: 'Anonymous questions', text: 'Not sure about a size? Ask your giftee anonymously. They can reply without ever knowing who asked.' },
]

const FAQ = [
  {
    q: 'Does everyone need an account?',
    a: 'The organiser signs up. Participants can either create a free account and join with the invite link, or simply open the personal link the organiser sends them — no password needed.',
  },
  {
    q: 'How do people find out who they’re buying for?',
    a: 'Once names are drawn, each person opens the app (or their personal link) and taps “Reveal my person”. A gift box opens and shows only their own match.',
  },
  {
    q: 'Can the organiser see the whole list?',
    a: 'No. Pairs are kept on the server and each person only receives their own. The organiser just sees who has looked, so they can join in the fun too.',
  },
  {
    q: 'Is the draw really random?',
    a: 'Yes. The server shuffles with a cryptographic random number generator, checks every rule, and validates the result before saving it. Nobody can draw themselves, nobody gets two gifts, and a draw can’t run twice.',
  },
  {
    q: 'What if two people have the same name?',
    a: 'Each name can only be in an event once. When people join with the invite link, names that are already taken disappear from the list, so nobody can pick the same person twice.',
  },
  {
    q: 'What happens if my exclusions are impossible?',
    a: 'We tell you before you draw, in plain words — for example “Asha and Ben can only give to Cy” — so you know exactly which rule to relax.',
  },
  {
    q: 'We’re all in the same room. Can we draw on one phone?',
    a: 'Yes. “Draw together” lets you pass one phone around. Each person taps their name, opens a gift, sees their match, and their name disappears from the list.',
  },
]

function TryTheReveal() {
  const [state, setState] = useState<GiftState>('idle')
  const open = () => {
    if (state !== 'idle') return
    setState('shaking')
    setTimeout(() => {
      setState('open')
      celebrate('burst')
    }, 900)
  }
  return (
    <div className="relative overflow-hidden rounded-[28px] bg-pine-800 px-6 py-10 text-center text-ivory">
      <Sparkles count={14} />
      <p className="relative text-sm font-semibold text-gold-300">Try it — this is what your participants see</p>
      <div className="relative mx-auto mt-4 h-[230px] w-[230px]">
        <button type="button" onClick={open} aria-label="Open the sample gift" className="absolute inset-0 rounded-full" disabled={state !== 'idle'}>
          <GiftBox state={state} size={230} />
        </button>
      </div>
      <div className="relative min-h-[92px]">
        <AnimatePresence mode="wait">
          {state === 'open' ? (
            <motion.div key="r" initial={{ opacity: 0, y: 12, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 0.35 }}>
              <p className="text-sm text-ivory/70">You’re the Secret Santa for</p>
              <p className="mt-1 font-display text-3xl font-semibold text-gold-300">Meera Iyer</p>
              <button type="button" className="mt-2 text-sm font-semibold text-ivory/70 underline underline-offset-4 hover:text-ivory" onClick={() => setState('idle')}>
                Wrap it up again
              </button>
            </motion.div>
          ) : (
            <motion.p key="q" exit={{ opacity: 0 }} className="pt-4 text-ivory/80">
              Tap the gift to reveal a sample Secret Santa.
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

function ExamplePreview() {
  const people = ['Ananya Rao', 'Rohan Mehta', 'Priya Nair', 'Kabir Shah', 'Meera Iyer', 'Arjun Das', 'Sara Thomas'].map((name, i) => ({ id: `x${i}`, name }))
  return (
    <div className="card relative overflow-hidden p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <Badge tone="pine">
            <span className="size-1.5 rounded-full bg-current" /> Ready to draw
          </Badge>
          <h3 className="mt-3 text-2xl font-semibold">North Pole Office Party</h3>
          <p className="mt-1 text-sm text-muted">Fri, 25 Dec · Level 4 break-out area</p>
        </div>
        <HollySprig size={56} className="shrink-0" />
      </div>
      <div className="mt-6 grid grid-cols-3 gap-3">
        {[
          ['8', 'People'],
          ['₹500–1.5k', 'Budget'],
          ['9 days', 'To go'],
        ].map(([v, l]) => (
          <div key={l} className="rounded-2xl bg-surface-2 p-3">
            <p className="font-display text-xl font-semibold">{v}</p>
            <p className="text-xs text-muted">{l}</p>
          </div>
        ))}
      </div>
      <div className="mt-6 flex items-center justify-between">
        <AvatarStack names={people} max={6} />
        <span className="text-sm font-semibold text-pine-ink">5 of 8 wishlists</span>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-2">
        <motion.div className="h-full rounded-full bg-gold-400" initial={{ width: 0 }} whileInView={{ width: '62%' }} viewport={{ once: true }} transition={{ duration: 1, ease: 'easeOut' }} />
      </div>
      <div className="mt-6 space-y-2">
        {people.slice(0, 3).map((p, i) => (
          <div key={p.id} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2.5">
            <Avatar name={p.name} seed={p.id} size={32} />
            <span className="flex-1 text-sm font-semibold">{p.name}</span>
            <Badge tone={i === 2 ? 'gold' : 'success'}>{i === 2 ? 'Invited' : 'Joined'}</Badge>
          </div>
        ))}
      </div>
    </div>
  )
}

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border-b border-line">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center justify-between gap-4 py-5 text-left">
        <span className="text-[17px] font-semibold">{q}</span>
        <ChevronDown className={`size-5 shrink-0 text-muted transition-transform duration-300 ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <p className="pb-5 pr-8 text-[15px] leading-relaxed text-muted">{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function LandingPage({ signedIn }: { signedIn: boolean }) {
  const start = signedIn ? '/events/new' : '/sign-up?next=/events/new'
  return (
    <div className="overflow-x-clip">
      {/* Hero */}
      <section className="relative">
        <div className="paper-texture absolute inset-0 -z-10 opacity-70" aria-hidden />
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-10 sm:px-6 md:grid-cols-[1.05fr_1fr] md:pb-24 md:pt-16">
          <div>
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <Badge tone="gold" icon={<SparklesIcon className="size-3.5" />}>
                Free · Real accounts · Works on any phone
              </Badge>
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="mt-5 text-5xl font-semibold leading-[1.02] sm:text-6xl lg:text-7xl"
            >
              Make Giving <span className="relative whitespace-nowrap text-cranberry-600 dark:text-cranberry-200">Magical.</span>
            </motion.h1>
            <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16, duration: 0.6 }} className="mt-5 max-w-lg text-lg leading-relaxed text-muted">
              Bring your favourite people together. Draw names, share wishes and make every gift a surprise.
            </motion.p>
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.24, duration: 0.6 }} className="mt-8 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href={start} variant="festive" size="lg" icon={<Gift className="size-5" />}>
                Create a Secret Santa
              </ButtonLink>
              <ButtonLink href={signedIn ? '/dashboard' : '/sign-in'} variant="secondary" size="lg">
                {signedIn ? 'My events' : 'Sign in'}
              </ButtonLink>
            </motion.div>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="mt-5 text-sm text-muted">
              Just looking?{' '}
              <Link href={signedIn ? '/dashboard?demo=1' : '/sign-up?next=/dashboard?demo=1'} className="font-semibold text-pine-ink underline-offset-4 hover:underline">
                Explore a demo event →
              </Link>
            </motion.p>
          </div>
          <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1, duration: 0.8, ease: [0.22, 1, 0.36, 1] }} className="relative mx-auto w-full max-w-[520px]">
            <HeroIllustration className="relative z-10 w-full" />
          </motion.div>
        </div>
        <Snowfall className="absolute" count={28} tone="gold" />
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
        <Reveal>
          <p className="eyebrow">How it works</p>
          <h2 className="mt-2 text-4xl font-semibold">Organised in two minutes</h2>
          <p className="mt-3 max-w-xl text-muted">No spreadsheets, no paper hats, no one accidentally drawing themselves.</p>
        </Reveal>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.08}>
              <motion.div whileHover={{ y: -4 }} className="card h-full p-6">
                <div className="flex items-center justify-between">
                  <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-pine-50 text-pine-700 dark:bg-pine-700/30 dark:text-pine-200">
                    <s.icon className="size-5" aria-hidden />
                  </span>
                  <span className="font-display text-4xl font-semibold text-gold-300/80">{i + 1}</span>
                </div>
                <h3 className="mt-5 text-lg font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-[15px] text-muted">{s.text}</p>
              </motion.div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Reveal demo + example */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid items-center gap-8 lg:grid-cols-2">
          <Reveal>
            <TryTheReveal />
          </Reveal>
          <Reveal delay={0.1}>
            <p className="eyebrow">See it in action</p>
            <h2 className="mt-2 text-4xl font-semibold">Everything in one cosy dashboard</h2>
            <p className="mt-3 text-muted">Track who has joined, whose wishlist is ready and how many days are left — then draw names with one tap.</p>
            <div className="mt-6">
              <ExamplePreview />
            </div>
          </Reveal>
        </div>
      </section>

      {/* Features */}
      <section className="relative bg-surface/60 py-20">
        <OrnamentGarland className="absolute inset-x-0 top-0 h-12 w-full opacity-80" />
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal>
            <p className="eyebrow">Features</p>
            <h2 className="mt-2 text-4xl font-semibold">More than a name picker</h2>
          </Reveal>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f, i) => (
              <Reveal key={f.title} delay={(i % 3) * 0.08}>
                <motion.div whileHover={{ y: -4 }} className="card h-full p-6">
                  <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-cranberry-50 text-cranberry-600 dark:bg-cranberry-700/25 dark:text-cranberry-200">
                    <f.icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="mt-5 text-lg font-semibold">{f.title}</h3>
                  <p className="mt-1.5 text-[15px] text-muted">{f.text}</p>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Why */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <Reveal>
          <p className="eyebrow">Why Secret Santa here</p>
          <h2 className="mt-2 max-w-2xl text-4xl font-semibold">Private by design, delightful by default</h2>
        </Reveal>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            { icon: Lock, title: 'Only what’s needed', text: 'A name and an email to sign in, nothing more. No ads, no tracking, and you can delete your account any time.' },
            { icon: HeartHandshake, title: 'Fair for everyone', text: 'A cryptographically secure shuffle on the server that respects every rule, is checked before it’s saved, and can only run once.' },
            { icon: Smartphone, title: 'Made for phones', text: 'Most people open their link from a chat. Every page is built for one thumb and a small screen first.' },
          ].map((w, i) => (
            <Reveal key={w.title} delay={i * 0.08}>
              <div className="flex gap-4">
                <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gold-100 text-gold-600 dark:bg-gold-500/15 dark:text-gold-300">
                  <w.icon className="size-5" aria-hidden />
                </span>
                <div>
                  <h3 className="text-lg font-semibold">{w.title}</h3>
                  <p className="mt-1.5 text-[15px] text-muted">{w.text}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-12 sm:px-6">
        <Reveal>
          <p className="eyebrow text-center">FAQ</p>
          <h2 className="mt-2 text-center text-4xl font-semibold">Questions, answered</h2>
        </Reveal>
        <div className="mt-8">
          {FAQ.map((f) => (
            <FaqItem key={f.q} {...f} />
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6">
        <div className="relative overflow-hidden rounded-[32px] bg-pine-700 px-6 py-14 text-center text-ivory sm:px-12">
          <Snowfall className="absolute" count={22} />
          <div className="relative">
            <h2 className="text-4xl font-semibold sm:text-5xl">Ready to spread some cheer?</h2>
            <p className="mx-auto mt-3 max-w-lg text-ivory/75">Set up your Secret Santa now and send the invites before your coffee gets cold.</p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <ButtonLink href={start} variant="gold" size="lg" icon={<Gift className="size-5" />}>
                Create a Secret Santa
              </ButtonLink>
              <ButtonLink href={signedIn ? '/dashboard?demo=1' : '/sign-up?next=/dashboard?demo=1'} variant="ghost" size="lg" className="text-ivory hover:bg-white/10">
                Explore the demo <ArrowRight className="size-4" />
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
