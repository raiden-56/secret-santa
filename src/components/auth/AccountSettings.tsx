'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { KeyRound, LogOut, Save, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Field, Input } from '@/components/ui/Field'
import { toast } from '@/components/ui/toast'
import { authClient } from '@/lib/auth-client'

export function AccountSettings({ name: initialName, email, hasPassword }: { name: string; email: string; hasPassword: boolean }) {
  const router = useRouter()
  const [name, setName] = useState(initialName)
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')

  const saveName = async (e: React.FormEvent) => {
    e.preventDefault()
    const n = name.trim().slice(0, 60)
    if (!n) return toast.error('Your name can’t be empty')
    setBusy('name')
    const res = await authClient.updateUser({ name: n })
    setBusy(null)
    if (res.error) return toast.error('Couldn’t save your name')
    toast.success('Name saved')
    router.refresh()
  }

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (next.length < 8) return toast.error('Use at least 8 characters for the new password')
    setBusy('pw')
    const res = await authClient.changePassword({ currentPassword: current, newPassword: next, revokeOtherSessions: true })
    setBusy(null)
    if (res.error) return toast.error('Your current password isn’t right')
    setCurrent('')
    setNext('')
    toast.success('Password changed', 'Other devices were signed out.')
  }

  return (
    <div className="space-y-5">
      <Card className="p-5 sm:p-6">
        <CardHeader title="Your profile" description={`Signed in as ${email}`} />
        <form onSubmit={saveName} className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
          <Field label="Name" className="flex-1" hint="Organisers see this name. It doesn’t change names already in events.">
            <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="name" />
          </Field>
          <Button type="submit" loading={busy === 'name'} icon={<Save className="size-4" />} className="sm:mb-6">
            Save
          </Button>
        </form>
      </Card>

      {hasPassword && (
        <Card className="p-5 sm:p-6">
          <CardHeader icon={<KeyRound className="size-5" />} title="Password" />
          <form onSubmit={changePassword} className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="Current password">
              <Input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" />
            </Field>
            <Field label="New password" hint="At least 8 characters.">
              <Input type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" />
            </Field>
            <div>
              <Button type="submit" variant="secondary" loading={busy === 'pw'}>
                Change password
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card className="flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6">
        <div>
          <p className="font-semibold">Sign out</p>
          <p className="text-sm text-muted">Sign out on this device.</p>
        </div>
        <Button
          variant="secondary"
          loading={busy === 'out'}
          icon={<LogOut className="size-4" />}
          onClick={async () => {
            setBusy('out')
            await authClient.signOut()
            router.push('/')
            router.refresh()
          }}
        >
          Sign out
        </Button>
      </Card>

      <Card className="border-cranberry-200 p-5 sm:p-6 dark:border-cranberry-700">
        <p className="font-semibold text-cranberry-700 dark:text-cranberry-200">Delete account</p>
        <p className="mt-1 text-sm text-muted">Deletes your account and every event you organise, including matches, wishlists and messages. In events run by others, your spot stays but is no longer linked to you. This can’t be undone.</p>
        <Button variant="danger" className="mt-4" icon={<Trash2 className="size-4" />} onClick={() => setConfirmDelete(true)}>
          Delete my account
        </Button>
      </Card>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete your account for good?"
        description="Everything you organise is deleted permanently."
        confirmLabel="Delete account"
        tone="danger"
        loading={busy === 'delete'}
        onClose={() => setConfirmDelete(false)}
        onConfirm={async () => {
          setBusy('delete')
          const res = await authClient.deleteUser(hasPassword ? { password: deletePassword } : {})
          setBusy(null)
          if (res.error) return toast.error('Couldn’t delete your account', hasPassword ? 'Check your password and try again.' : 'Sign out and back in, then try again.')
          setConfirmDelete(false)
          toast.success('Your account was deleted')
          router.push('/')
          router.refresh()
        }}
      >
        {hasPassword && (
          <Field label="Type your password to confirm">
            <Input type="password" value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} autoComplete="current-password" />
          </Field>
        )}
      </ConfirmDialog>
    </div>
  )
}
