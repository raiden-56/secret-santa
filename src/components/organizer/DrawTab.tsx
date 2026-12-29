'use client'
import { useState } from 'react'
import { Check, Gift, Lock, PartyPopper, RotateCcw, Shuffle, Users } from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { CelebrationOverlay } from '@/components/animations/CelebrationOverlay'
import { MIN_PARTICIPANTS } from '@/lib/draw-engine'
import { formatDate } from '@/lib/format'
import { useAction } from '@/lib/useAction'
import { completeAction, drawAction, resetDrawAction } from '@/server/actions'
import type { OrganizerData } from './OrganizerDashboard'
import { Feasibility } from './RulesTab'

export function DrawTab({ data }: { data: OrganizerData }) {
  // Kept outside the two views so the celebration survives the refresh after drawing.
  const [celebrating, setCelebrating] = useState(false)
  return (
    <>
      <DrawView data={data} onDrawn={() => setCelebrating(true)} />
      <CelebrationOverlay open={celebrating} title="Names are drawn!" onClose={() => setCelebrating(false)} actions={<Button variant="gold" onClick={() => setCelebrating(false)}>Back to the event</Button>}>
        Everyone can now open the app or their link to unwrap their match.
      </CelebrationOverlay>
    </>
  )
}

function DrawView({ data, onDrawn }: { data: OrganizerData; onDrawn: () => void }) {
  const { event, participants } = data
  const { run, pending } = useAction()
  const [confirm, setConfirm] = useState(false)
  const [reset, setReset] = useState(false)
  const canDraw = participants.length >= MIN_PARTICIPANTS && data.feasibility.ok
  const notJoined = participants.filter((p) => !p.joined).length

  if (event.phase === 'open') {
    return (
      <Card className="p-6">
        <CardHeader icon={<Shuffle className="size-5" />} title="Draw names" description="Everyone gets exactly one person to buy for. Nobody draws themselves, and every rule is respected." />
        <div className="mt-5 space-y-4">
          <Feasibility data={data} />
          {notJoined > 0 && participants.length >= MIN_PARTICIPANTS && (
            <p className="text-sm text-muted">
              {notJoined} {notJoined === 1 ? 'person hasn’t' : 'people haven’t'} joined yet. That’s fine. They’ll see their match whenever they open their link.
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="festive" size="lg" disabled={!canDraw} onClick={() => setConfirm(true)} icon={<Gift className="size-5" />}>
              Draw names
            </Button>
            <p className="flex items-center gap-1.5 text-sm text-muted">
              <Lock className="size-4" aria-hidden /> Even you won’t see who has whom.
            </p>
          </div>
        </div>
        <ConfirmDialog
          open={confirm}
          title="Ready to draw names?"
          description={`${participants.length} people will each get one person to buy for. After the draw, the list and rules are locked (you can reset if you really need to).`}
          confirmLabel="Draw names"
          tone="festive"
          loading={pending === 'draw'}
          onClose={() => setConfirm(false)}
          onConfirm={async () => {
            const r = await run('draw', () => drawAction(event.id))
            setConfirm(false)
            if (r) onDrawn()
          }}
        />
      </Card>
    )
  }

  const seen = participants.filter((p) => p.revealed)
  const waiting = participants.filter((p) => !p.revealed)

  return (
    <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
      <Card className="p-6">
        <CardHeader icon={<PartyPopper className="size-5" />} title="Names are drawn" description={event.drawnAt ? `Drawn on ${formatDate(event.drawnAt.slice(0, 10))}. Pairs are private: each person only sees their own.` : undefined} />
        <div className="mt-5">
          <div className="flex items-center justify-between text-sm font-semibold">
            <span>
              {seen.length} of {participants.length} have seen their match
            </span>
            <span className="text-muted">{Math.round((seen.length / Math.max(1, participants.length)) * 100)}%</span>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface-2">
            <div className="h-full rounded-full bg-gold-400 transition-[width] duration-700" style={{ width: `${(seen.length / Math.max(1, participants.length)) * 100}%` }} />
          </div>
        </div>
        {waiting.length > 0 && (
          <div className="mt-5">
            <p className="text-sm font-semibold">Still to look</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {waiting.map((p) => (
                <span key={p.id} className="flex items-center gap-2 rounded-full border border-line py-1 pl-1 pr-3 text-sm">
                  <Avatar name={p.name} seed={p.id} size={24} /> {p.name}
                </span>
              ))}
            </div>
            <p className="mt-3 text-sm text-muted">Nudge them with the invite link, or their personal link from the People tab.</p>
          </div>
        )}
        {waiting.length === 0 && (
          <p className="mt-5 flex items-center gap-2 text-sm font-semibold text-success">
            <Check className="size-4" /> Everyone knows who they’re buying for.
          </p>
        )}
      </Card>

      <div className="space-y-5">
        <Card className="p-5">
          <CardHeader icon={<Users className="size-5" />} title="All in one room?" description="Pass one phone around. Each person taps their name, opens a gift and sees their match. Their name then disappears." />
          <ButtonLink href={`/events/${event.id}/draw-together`} variant="secondary" className="mt-4 w-full">
            Start “draw together”
          </ButtonLink>
        </Card>
        <Card className="p-5">
          <h3 className="font-semibold">After the exchange</h3>
          {event.phase === 'completed' ? (
            <Button variant="secondary" className="mt-3 w-full" loading={pending === 'complete'} onClick={() => run('complete', () => completeAction(event.id, false))}>
              Reopen event
            </Button>
          ) : (
            <Button variant="secondary" className="mt-3 w-full" loading={pending === 'complete'} icon={<Check className="size-4" />} onClick={() => run('complete', () => completeAction(event.id, true), { success: 'Marked as done. Merry Christmas!' })}>
              Mark gifts as exchanged
            </Button>
          )}
          <Button variant="danger" className="mt-3 w-full" icon={<RotateCcw className="size-4" />} onClick={() => setReset(true)}>
            Reset the draw
          </Button>
        </Card>
      </div>

      <ConfirmDialog
        open={reset}
        title="Reset the draw?"
        description="Everyone’s match is deleted, along with anonymous messages and what people planned to buy. You can then edit people and rules and draw again. Tell everyone, because their match will change."
        confirmLabel="Reset draw"
        tone="danger"
        loading={pending === 'reset'}
        onClose={() => setReset(false)}
        onConfirm={async () => {
          await run('reset', () => resetDrawAction(event.id), { success: 'Draw reset' })
          setReset(false)
        }}
      />
    </div>
  )
}
