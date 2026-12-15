'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Archive, ArchiveRestore, Copy, KeyRound, Save, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Switch } from '@/components/ui/Switch'
import { toast } from '@/components/ui/toast'
import { EventDetailsForm } from '@/components/events/EventDetailsForm'
import { useAction } from '@/lib/useAction'
import { archiveAction, deleteEventAction, duplicateEventAction, rotateInviteAction, updateDetailsAction, updateOptionsAction } from '@/server/actions'
import type { Occasion } from '@/lib/types'
import type { CURRENCIES } from '@/lib/labels'
import type { OrganizerData } from './OrganizerDashboard'

export function SettingsTab({ data }: { data: OrganizerData }) {
  const { event } = data
  const router = useRouter()
  const { run, pending } = useAction()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [confirmRotate, setConfirmRotate] = useState(false)

  return (
    <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
      <Card className="p-5 sm:p-6">
        <CardHeader title="Event details" description="Changes show up for everyone straight away." />
        <div className="mt-6">
          <EventDetailsForm
            formId="settings-details"
            defaultValues={{
              name: event.name,
              description: event.description,
              occasion: event.occasion as Occasion,
              exchangeDate: event.exchangeDate ?? '',
              location: event.location,
              currency: event.currency as (typeof CURRENCIES)[number],
              budgetMin: event.budgetMin,
              budgetMax: event.budgetMax,
              instructions: event.instructions,
            }}
            onSubmit={(d) => run('save', () => updateDetailsAction(event.id, d), { success: 'Details saved' })}
          />
          <Button type="submit" form="settings-details" className="mt-6" loading={pending === 'save'} icon={<Save className="size-4" />}>
            Save details
          </Button>
        </div>
      </Card>

      <div className="space-y-5">
        <Card className="space-y-5 p-5">
          <Switch
            checked={event.allowSelfJoin}
            disabled={pending === 'self'}
            onChange={(v) => run('self', () => updateOptionsAction(event.id, { allowSelfJoin: v }))}
            label="People can add themselves"
            description="With the invite link, before the draw. If off, they can only pick a name you added."
          />
          <div className="border-t border-line pt-5">
            <p className="font-semibold">Invite link</p>
            <p className="mt-0.5 text-[13px] text-muted">Shared it somewhere public by mistake? Make a new one. The old link stops working.</p>
            <Button variant="secondary" size="sm" className="mt-3" icon={<KeyRound className="size-4" />} onClick={() => setConfirmRotate(true)}>
              New invite link
            </Button>
          </div>
        </Card>

        <Card className="space-y-3 p-5">
          <p className="font-semibold">Manage event</p>
          <Button
            variant="secondary"
            className="w-full"
            loading={pending === 'dup'}
            icon={<Copy className="size-4" />}
            onClick={async () => {
              const r = await run('dup', () => duplicateEventAction(event.id), { refresh: false })
              if (r) {
                toast.success('Copied for next year', 'Same people. This year’s pairs won’t repeat.')
                router.push(`/events/${r.id}`)
              }
            }}
          >
            Run it again next year
          </Button>
          <Button
            variant="secondary"
            className="w-full"
            loading={pending === 'archive'}
            icon={event.archived ? <ArchiveRestore className="size-4" /> : <Archive className="size-4" />}
            onClick={() => run('archive', () => archiveAction(event.id, !event.archived), { success: event.archived ? 'Event restored' : 'Event archived' })}
          >
            {event.archived ? 'Restore from archive' : 'Archive event'}
          </Button>
          <Button variant="danger" className="w-full" icon={<Trash2 className="size-4" />} onClick={() => setConfirmDelete(true)}>
            Delete event
          </Button>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmRotate}
        title="Make a new invite link?"
        description="The current invite link will stop working. People who already joined are not affected."
        confirmLabel="Make new link"
        loading={pending === 'rotate'}
        onClose={() => setConfirmRotate(false)}
        onConfirm={async () => {
          await run('rotate', () => rotateInviteAction(event.id), { success: 'New invite link ready' })
          setConfirmRotate(false)
        }}
      />
      <ConfirmDialog
        open={confirmDelete}
        title={`Delete “${event.name}”?`}
        description="This permanently deletes the event, everyone’s matches, wishlists and messages. It can’t be undone."
        confirmLabel="Delete forever"
        tone="danger"
        loading={pending === 'delete'}
        onClose={() => setConfirmDelete(false)}
        onConfirm={async () => {
          const r = await run('delete', () => deleteEventAction(event.id), { refresh: false })
          if (r !== undefined) {
            toast.success('Event deleted')
            router.push('/dashboard')
            router.refresh()
          }
        }}
      />
    </div>
  )
}
