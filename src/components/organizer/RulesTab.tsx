'use client'
import { useState } from 'react'
import { AlertTriangle, ArrowLeftRight, ArrowRight, Ban, CheckCircle2, History, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { Field, Select } from '@/components/ui/Field'
import { Switch } from '@/components/ui/Switch'
import { MIN_PARTICIPANTS } from '@/lib/draw-engine'
import { useAction } from '@/lib/useAction'
import { addExclusionAction, removeExclusionAction, updateOptionsAction } from '@/server/actions'
import type { OrganizerData } from './OrganizerDashboard'

export function Feasibility({ data }: { data: OrganizerData }) {
  if (data.participants.length < MIN_PARTICIPANTS) {
    return (
      <div className="flex items-start gap-3 rounded-2xl bg-surface-2 p-4 text-sm">
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden />
        <p>Add at least {MIN_PARTICIPANTS} people before drawing names.</p>
      </div>
    )
  }
  if (data.feasibility.ok) {
    return (
      <div className="flex items-start gap-3 rounded-2xl bg-pine-50 p-4 text-sm text-pine-800 dark:bg-pine-700/25 dark:text-pine-100" role="status">
        <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success dark:text-pine-300" aria-hidden />
        <p>
          <strong>Good to go.</strong> A fair draw is possible with these rules.
        </p>
      </div>
    )
  }
  return (
    <div className="rounded-2xl bg-cranberry-50 p-4 text-sm text-cranberry-700 dark:bg-cranberry-700/20 dark:text-cranberry-100" role="alert">
      <p className="flex items-center gap-2 font-semibold">
        <AlertTriangle className="size-5 shrink-0" aria-hidden /> These rules make a draw impossible
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-9">
        {data.feasibility.issues.map((i) => (
          <li key={i.message}>{i.message}</li>
        ))}
      </ul>
    </div>
  )
}

export function RulesTab({ data }: { data: OrganizerData }) {
  const { event, participants, exclusions } = data
  const locked = event.phase !== 'open'
  const { run, pending } = useAction()
  const [giver, setGiver] = useState('')
  const [receiver, setReceiver] = useState('')
  const [both, setBoth] = useState(true)
  const nameOf = (id: string) => participants.find((p) => p.id === id)?.name ?? 'Someone'

  return (
    <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
      <Card className="p-5">
        <CardHeader icon={<Ban className="size-5" />} title="Who shouldn’t draw whom" description="Keep couples, siblings or housemates apart." />
        {locked && <p className="mt-4 rounded-xl bg-surface-2 p-3 text-sm text-muted">Names are drawn, so rules are locked.</p>}
        {!locked && participants.length >= 2 && (
          <form
            className="mt-5 space-y-4"
            onSubmit={async (e) => {
              e.preventDefault()
              if (!giver || !receiver) return
              const ok = await run('add', () => addExclusionAction(event.id, { giverId: giver, receiverId: receiver, bidirectional: both }), { success: 'Rule added' })
              if (ok !== undefined) {
                setGiver('')
                setReceiver('')
              }
            }}
          >
            <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
              <Field label="This person">
                <Select value={giver} onChange={(e) => setGiver(e.target.value)}>
                  <option value="">Choose…</option>
                  {participants.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <span className="hidden pb-3 text-sm font-semibold text-muted sm:block">can’t draw</span>
              <Field label="This person">
                <Select value={receiver} onChange={(e) => setReceiver(e.target.value)}>
                  <option value="">Choose…</option>
                  {participants
                    .filter((p) => p.id !== giver)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                </Select>
              </Field>
            </div>
            <Switch checked={both} onChange={setBoth} label="Both ways" description="Neither of them can draw the other." />
            <Button type="submit" disabled={!giver || !receiver} loading={pending === 'add'}>
              Add rule
            </Button>
          </form>
        )}
        <ul className="mt-5 space-y-2">
          {exclusions.length === 0 && <li className="text-sm text-muted">No rules yet. Anyone can draw anyone (except themselves).</li>}
          {exclusions.map((x) => (
            <li key={x.id} className="flex items-center gap-2 rounded-xl border border-line px-3 py-2.5 text-sm">
              <span className="font-semibold">{nameOf(x.giverId)}</span>
              {x.bidirectional ? <ArrowLeftRight className="size-4 text-cranberry-600" aria-label="and" /> : <ArrowRight className="size-4 text-cranberry-600" aria-label="can't draw" />}
              <span className="flex-1 font-semibold">{nameOf(x.receiverId)}</span>
              {!locked && (
                <button type="button" onClick={() => run(`rm-${x.id}`, () => removeExclusionAction(event.id, x.id))} className="rounded-lg p-1.5 text-muted hover:bg-cranberry-50 hover:text-cranberry-600" aria-label="Remove rule">
                  <Trash2 className="size-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      </Card>

      <div className="space-y-5">
        <Card className="p-5">
          <CardHeader icon={<History className="size-5" />} title="Last year’s pairs" />
          <div className="mt-4">
            <Switch
              checked={event.avoidPrevious}
              disabled={locked || pending === 'prev'}
              onChange={(v) => run('prev', () => updateOptionsAction(event.id, { avoidPrevious: v }))}
              label="Don’t repeat last year’s pairs"
              description={data.previousPairCount ? `${data.previousPairCount} pairs from last year will be avoided.` : 'Copy a finished event with “Run it again next year” in Settings to fill this in.'}
            />
          </div>
        </Card>
        {!locked && <Feasibility data={data} />}
      </div>
    </div>
  )
}
