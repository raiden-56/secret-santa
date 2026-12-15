'use client'
import { Link2, Mail } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { toast } from '@/components/ui/toast'
import { useAction } from '@/lib/useAction'
import { emailInvitesAction } from '@/server/actions'
import { ShareButtons } from './ShareButtons'

export function InviteCard({ eventId, eventName, inviteUrl, drawn, emailOn, hasEmails }: { eventId: string; eventName: string; inviteUrl: string; drawn: boolean; emailOn: boolean; hasEmails: boolean }) {
  const { run, pending } = useAction()
  const message = drawn
    ? `🎁 Names are drawn for "${eventName}"! Sign in to see who you're buying for:`
    : `🎄 You're invited to our Secret Santa "${eventName}"! Join here, pick your name and add a few gift ideas:`
  return (
    <div className="relative overflow-hidden rounded-[var(--radius-card)] bg-pine-700 p-5 text-ivory sm:p-6">
      <div className="paper-texture absolute inset-0 opacity-40" aria-hidden />
      <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-semibold text-gold-300">
            <Link2 className="size-4" aria-hidden /> Invite link
          </p>
          <p className="mt-1 text-[15px] text-ivory/80">Anyone with this link can sign in and pick their name. Taken names disappear from the list.</p>
          <p className="mt-2 truncate rounded-xl bg-white/10 px-3 py-2 font-mono text-sm">{inviteUrl}</p>
        </div>
        <div className="flex shrink-0 flex-col gap-2 [&_button]:border-white/20">
          <ShareButtons url={inviteUrl} message={message} title={eventName} />
          {emailOn && hasEmails && (
            <Button
              variant="gold"
              size="sm"
              loading={pending === 'email'}
              icon={<Mail className="size-4" />}
              onClick={async () => {
                const r = await run('email', () => emailInvitesAction(eventId), { refresh: false })
                if (r) toast.success(r.sent ? `Sent ${r.sent} email${r.sent === 1 ? '' : 's'}` : 'Nobody had an email address')
              }}
            >
              Email everyone their personal link
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

