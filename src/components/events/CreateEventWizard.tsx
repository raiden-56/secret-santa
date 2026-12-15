'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check, ClipboardPaste, Gift, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Field, Input, Textarea } from '@/components/ui/Field'
import { Switch } from '@/components/ui/Switch'
import { Avatar } from '@/components/ui/Avatar'
import { Modal } from '@/components/ui/Modal'
import { toast } from '@/components/ui/toast'
import { celebrate } from '@/components/animations/celebrate'
import { EventDetailsForm, OCCASION_ICON } from './EventDetailsForm'
import { createEventAction } from '@/server/actions'
import type { EventDetails, EventDetailsInput } from '@/lib/schemas'
import { OCCASION_LABEL } from '@/lib/labels'
import { cleanText, normalizeName } from '@/lib/sanitize'
import { formatBudget, formatDate, todayISO } from '@/lib/format'
import { cn } from '@/lib/cn'

const STEPS = ['Details', 'People', 'Review'] as const

interface Person {
  key: string
  name: string
  email: string
}

function Stepper({ step }: { step: number }) {
  return (
    <ol className="flex items-center gap-2" aria-label="Progress">
      {STEPS.map((label, i) => (
        <li key={label} className="flex flex-1 items-center gap-2">
          <span className="flex items-center gap-2" aria-current={i === step ? 'step' : undefined}>
            <span
              className={cn(
                'flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold transition-colors',
                i === step ? 'bg-cranberry-600 text-ivory' : i < step ? 'bg-pine-700 text-ivory dark:bg-pine-500' : 'bg-surface-2 text-muted ring-1 ring-line',
              )}
            >
              {i < step ? <Check className="size-4" /> : i + 1}
            </span>
            <span className={cn('hidden text-sm font-semibold sm:block', i === step ? 'text-ink' : 'text-muted')}>{label}</span>
          </span>
          {i < STEPS.length - 1 && <span className={cn('h-0.5 flex-1 rounded-full', i < step ? 'bg-pine-600' : 'bg-line')} />}
        </li>
      ))}
    </ol>
  )
}

export function CreateEventWizard({ organizerName }: { organizerName: string }) {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [details, setDetails] = useState<EventDetails | null>(null)
  const [defaults] = useState<EventDetailsInput>(() => ({
    name: `Secret Santa ${new Date().getFullYear()}`,
    description: '',
    occasion: 'christmas',
    exchangeDate: todayISO(14),
    location: '',
    currency: 'INR',
    budgetMin: 0,
    budgetMax: 1000,
    instructions: '',
  }))
  const [organizerJoins, setOrganizerJoins] = useState(true)
  const [allowSelfJoin, setAllowSelfJoin] = useState(true)
  const [people, setPeople] = useState<Person[]>([])
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [nameError, setNameError] = useState<string | null>(null)
  const [pasteOpen, setPasteOpen] = useState(false)
  const [pasteText, setPasteText] = useState('')
  const [busy, setBusy] = useState(false)

  const taken = new Set([...(organizerJoins ? [normalizeName(organizerName)] : []), ...people.map((p) => normalizeName(p.name))])
  const total = people.length + (organizerJoins ? 1 : 0)

  const addPerson = (e?: React.FormEvent) => {
    e?.preventDefault()
    const n = cleanText(name, 60)
    if (!n) return setNameError('Type a name first.')
    if (taken.has(normalizeName(n))) return setNameError(`${n} is already on the list. Add an initial to tell them apart.`)
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setNameError('That email doesn’t look right (or leave it empty).')
    setPeople((p) => [...p, { key: crypto.randomUUID(), name: n, email: email.trim() }])
    setName('')
    setEmail('')
    setNameError(null)
  }

  const importPasted = () => {
    const seen = new Set(taken)
    const added: Person[] = []
    let skipped = 0
    for (const line of pasteText.split(/[\n,;]+/)) {
      const n = cleanText(line, 60)
      if (!n) continue
      const k = normalizeName(n)
      if (seen.has(k)) {
        skipped++
        continue
      }
      seen.add(k)
      added.push({ key: crypto.randomUUID(), name: n, email: '' })
    }
    setPeople((p) => [...p, ...added])
    setPasteOpen(false)
    setPasteText('')
    toast.success(`Added ${added.length} ${added.length === 1 ? 'person' : 'people'}`, skipped ? `${skipped} duplicate name${skipped === 1 ? '' : 's'} skipped` : undefined)
  }

  const create = async () => {
    if (!details) return setStep(0)
    setBusy(true)
    const res = await createEventAction({
      details,
      organizerJoins,
      organizerName,
      participants: people.map((p) => ({ name: p.name, email: p.email })),
      allowSelfJoin,
    })
    if (!res.ok) {
      setBusy(false)
      toast.error('Couldn’t create the event', res.error)
      return
    }
    celebrate('burst')
    router.push(`/events/${res.data.id}?created=1`)
  }

  const OccIcon = details ? OCCASION_ICON[details.occasion] : Gift

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <p className="eyebrow">New Secret Santa</p>
      <h1 className="mt-1 text-4xl font-semibold">Let’s set it up</h1>
      <div className="mt-6">
        <Stepper step={step} />
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.2 }} className="card mt-6 p-5 sm:p-7">
          {step === 0 && (
            <>
              <EventDetailsForm
                formId="details"
                defaultValues={details ?? defaults}
                onSubmit={(d) => {
                  setDetails(d)
                  setStep(1)
                }}
              />
              <div className="mt-8 flex justify-end">
                <Button type="submit" form="details" icon={<ArrowRight className="size-4" />}>
                  Next: people
                </Button>
              </div>
            </>
          )}

          {step === 1 && (
            <div className="space-y-6">
              <Switch checked={organizerJoins} onChange={setOrganizerJoins} label={`I’m taking part too (${organizerName})`} description="You’ll get a match like everyone else. You still won’t see anyone else’s." />
              <form onSubmit={addPerson} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-start" noValidate>
                <Field label="Name" error={nameError ?? undefined}>
                  <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Priya Nair" maxLength={60} />
                </Field>
                <Field label="Email" optional>
                  <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="For email invites" />
                </Field>
                <Button type="submit" variant="secondary" className="sm:mt-7" icon={<Plus className="size-4" />}>
                  Add
                </Button>
              </form>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-muted">
                  {total} {total === 1 ? 'person' : 'people'} so far. You can also add people later, or let them join with the invite link.
                </p>
                <Button variant="ghost" size="sm" icon={<ClipboardPaste className="size-4" />} onClick={() => setPasteOpen(true)}>
                  Paste a list
                </Button>
              </div>
              <ul className="space-y-2">
                {organizerJoins && (
                  <li className="flex items-center gap-3 rounded-xl border border-line px-3 py-2.5">
                    <Avatar name={organizerName} size={32} />
                    <span className="flex-1 text-sm font-semibold">{organizerName}</span>
                    <span className="text-xs font-semibold text-muted">You</span>
                  </li>
                )}
                <AnimatePresence initial={false}>
                  {people.map((p) => (
                    <motion.li key={p.key} layout initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 20 }} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2.5">
                      <Avatar name={p.name} seed={p.key} size={32} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{p.name}</span>
                        {p.email && <span className="block truncate text-xs text-muted">{p.email}</span>}
                      </span>
                      <button type="button" onClick={() => setPeople((all) => all.filter((x) => x.key !== p.key))} className="rounded-lg p-2 text-muted hover:bg-cranberry-50 hover:text-cranberry-600" aria-label={`Remove ${p.name}`}>
                        <Trash2 className="size-4" />
                      </button>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
              <Switch checked={allowSelfJoin} onChange={setAllowSelfJoin} label="Let people add themselves with the invite link" description="If off, people can only pick a name you’ve added." />
              <div className="flex justify-between gap-3">
                <Button variant="ghost" icon={<ArrowLeft className="size-4" />} onClick={() => setStep(0)}>
                  Back
                </Button>
                <Button onClick={() => setStep(2)} icon={<ArrowRight className="size-4" />}>
                  Next: review
                </Button>
              </div>
            </div>
          )}

          {step === 2 && details && (
            <div className="space-y-5">
              <div className="flex items-start gap-4">
                <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-cranberry-50 text-cranberry-600 dark:bg-cranberry-700/25 dark:text-cranberry-200">
                  <OccIcon className="size-6" aria-hidden />
                </span>
                <div>
                  <h2 className="text-2xl font-semibold">{details.name}</h2>
                  <p className="text-sm text-muted">
                    {OCCASION_LABEL[details.occasion]} · {formatDate(details.exchangeDate ?? undefined)} · {formatBudget(details.budgetMin, details.budgetMax, details.currency)}
                  </p>
                </div>
              </div>
              <div className="rounded-2xl bg-surface-2 p-4 text-sm">
                <p className="font-semibold">{total} {total === 1 ? 'person' : 'people'}</p>
                <p className="mt-1 text-muted">{[...(organizerJoins ? [organizerName] : []), ...people.map((p) => p.name)].join(', ') || 'Nobody yet — share the invite link after creating the event.'}</p>
              </div>
              <ul className="space-y-2 text-sm text-muted">
                <li>• Next you’ll get an invite link to share, plus a personal link for each person.</li>
                <li>• Add rules like “couples don’t draw each other” before you draw.</li>
                <li>• Draw names when everyone’s in. Each person sees only their own match.</li>
              </ul>
              <div className="flex justify-between gap-3">
                <Button variant="ghost" icon={<ArrowLeft className="size-4" />} onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button variant="festive" loading={busy} onClick={create} icon={<Gift className="size-4" />}>
                  Create event
                </Button>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <Modal
        open={pasteOpen}
        onClose={() => setPasteOpen(false)}
        title="Paste a list of names"
        description="One name per line, or separated by commas. Duplicates are skipped."
        footer={
          <>
            <Button variant="ghost" onClick={() => setPasteOpen(false)}>
              Cancel
            </Button>
            <Button onClick={importPasted} disabled={!pasteText.trim()}>
              Add names
            </Button>
          </>
        }
      >
        <Textarea rows={8} value={pasteText} onChange={(e) => setPasteText(e.target.value)} placeholder={'Aanya\nRohan\nMeera'} />
      </Modal>
    </div>
  )
}
