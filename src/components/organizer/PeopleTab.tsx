'use client'
import { useState } from 'react'
import { Check, Eye, KeyRound, Link2, Pencil, Plus, RefreshCw, Search, Trash2, UserCheck } from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Field, Input } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { cleanText, normalizeName } from '@/lib/sanitize'
import { useAction } from '@/lib/useAction'
import { addParticipantAction, removeParticipantAction, resetLinkAction, updateParticipantAction } from '@/server/actions'
import type { OrganizerData } from './OrganizerDashboard'
import { ShareButtons } from './ShareButtons'

type Person = OrganizerData['participants'][number]

export function PeopleTab({ data, origin }: { data: OrganizerData; origin: string }) {
  const { event, participants } = data
  const locked = event.phase !== 'open'
  const { run, pending } = useAction()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<Person | null>(null)
  const [removing, setRemoving] = useState<Person | null>(null)
  const [linkFor, setLinkFor] = useState<Person | null>(null)
  const [resetting, setResetting] = useState<Person | null>(null)

  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    const n = cleanText(name, 60)
    if (!n) return setError('Type a name first.')
    if (participants.some((p) => normalizeName(p.name) === normalizeName(n))) return setError(`${n} is already in this event. Add an initial to tell them apart.`)
    setError(null)
    const ok = await run('add', () => addParticipantAction(event.id, { name: n, email }), { success: `${n} added` })
    if (ok !== undefined) {
      setName('')
      setEmail('')
    }
  }

  const shown = query ? participants.filter((p) => normalizeName(p.name).includes(normalizeName(query))) : participants
  const personalUrl = (p: Person) => `${origin}/p/${p.accessToken}`

  return (
    <div className="space-y-5">
      {locked ? (
        <p className="rounded-2xl bg-surface-2 p-4 text-sm text-muted">Names are drawn, so the list is locked. Reset the draw in the Draw tab if you need to add or remove someone.</p>
      ) : (
        <form onSubmit={add} className="card grid gap-3 p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-start" noValidate>
          <Field label="Add a person" error={error ?? undefined}>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" maxLength={60} />
          </Field>
          <Field label="Email" optional>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="For email invites" />
          </Field>
          <Button type="submit" className="sm:mt-7" loading={pending === 'add'} icon={<Plus className="size-4" />}>
            Add
          </Button>
        </form>
      )}

      {participants.length > 6 && (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search people" className="pl-10" aria-label="Search people" />
        </div>
      )}

      <ul className="card divide-y divide-line">
        {shown.length === 0 && <li className="p-6 text-center text-sm text-muted">{participants.length ? 'No one matches that search.' : 'No one yet. Add people above or share the invite link.'}</li>}
        {shown.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3 sm:flex-nowrap">
            <Avatar name={p.name} seed={p.id} size={40} />
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 font-semibold">
                {p.name}
                {p.isMe && <Badge tone="pine">You</Badge>}
              </p>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                {p.email && <span className="truncate">{p.email}</span>}
                {p.hasAccount ? (
                  <span className="flex items-center gap-1 text-success">
                    <UserCheck className="size-3.5" /> Joined with account
                  </span>
                ) : p.joined ? (
                  <span className="flex items-center gap-1 text-success">
                    <Eye className="size-3.5" /> Opened their link
                  </span>
                ) : (
                  <span>Not joined yet</span>
                )}
                <span>
                  {p.wishCount} idea{p.wishCount === 1 ? '' : 's'}
                </span>
                {locked && (p.revealed ? <span className="flex items-center gap-1 text-cranberry-600 dark:text-cranberry-200"><Check className="size-3.5" /> Seen their match</span> : <span>Hasn’t looked yet</span>)}
              </p>
            </div>
            <div className="flex items-center gap-1">
              {!p.isMe && (
                <Button variant="secondary" size="sm" icon={<Link2 className="size-4" />} onClick={() => setLinkFor(p)}>
                  Personal link
                </Button>
              )}
              {!locked && (
                <>
                  <button type="button" onClick={() => setEditing(p)} className="rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-ink" aria-label={`Edit ${p.name}`}>
                    <Pencil className="size-4" />
                  </button>
                  {!p.isMe && (
                    <button type="button" onClick={() => setRemoving(p)} className="rounded-lg p-2 text-muted hover:bg-cranberry-50 hover:text-cranberry-600" aria-label={`Remove ${p.name}`}>
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </>
              )}
            </div>
          </li>
        ))}
      </ul>

      <Modal open={!!linkFor} onClose={() => setLinkFor(null)} title={`${linkFor?.name ?? ''}’s personal link`} description="For people who don’t want an account. It opens their own page: wishlist now, their match after the draw. Send it only to them.">
        {linkFor && (
          <div className="space-y-4">
            <p className="break-all rounded-xl bg-surface-2 px-3 py-2.5 font-mono text-sm">{personalUrl(linkFor)}</p>
            <ShareButtons
              url={personalUrl(linkFor)}
              title={event.name}
              message={`🎅 Hi ${linkFor.name}! Here's your personal Secret Santa link for "${event.name}". Add your wishlist${locked ? ' and find out who you are buying for' : ''}. Please don't share it:`}
            />
            <div className="flex items-start gap-3 rounded-2xl border border-line p-3 text-sm">
              <KeyRound className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
              <p className="flex-1 text-muted">Sent it to the wrong person? Make a new link. The old one stops working straight away.</p>
              <Button variant="ghost" size="sm" icon={<RefreshCw className="size-4" />} onClick={() => setResetting(linkFor)}>
                New link
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <EditPersonModal person={editing} onClose={() => setEditing(null)} onSave={async (n, em) => {
        if (!editing) return
        const ok = await run('edit', () => updateParticipantAction(event.id, editing.id, { name: n, email: em }), { success: 'Saved' })
        if (ok !== undefined) setEditing(null)
      }} saving={pending === 'edit'} />

      <ConfirmDialog
        open={!!removing}
        title={`Remove ${removing?.name}?`}
        description="Their wishlist is deleted too. You can add them again later."
        confirmLabel="Remove"
        tone="danger"
        loading={pending === 'remove'}
        onClose={() => setRemoving(null)}
        onConfirm={async () => {
          if (!removing) return
          await run('remove', () => removeParticipantAction(event.id, removing.id), { success: `${removing.name} removed` })
          setRemoving(null)
        }}
      />

      <ConfirmDialog
        open={!!resetting}
        title="Make a new personal link?"
        description={`${resetting?.name}’s current link will stop working. You’ll need to send them the new one.`}
        confirmLabel="Make new link"
        loading={pending === 'reset'}
        onClose={() => setResetting(null)}
        onConfirm={async () => {
          if (!resetting) return
          await run('reset', () => resetLinkAction(event.id, resetting.id), { success: 'New link ready' })
          setResetting(null)
          setLinkFor(null)
        }}
      />
    </div>
  )
}

function EditPersonModal({ person, onClose, onSave, saving }: { person: Person | null; onClose: () => void; onSave: (name: string, email: string) => void; saving: boolean }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [lastId, setLastId] = useState<string | null>(null)
  if (person && person.id !== lastId) {
    setLastId(person.id)
    setName(person.name)
    setEmail(person.email ?? '')
  }
  return (
    <Modal
      open={!!person}
      onClose={onClose}
      title="Edit person"
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={saving} onClick={() => onSave(name, email)}>
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Name">
          <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
        </Field>
        <Field label="Email" optional>
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
      </div>
    </Modal>
  )
}
