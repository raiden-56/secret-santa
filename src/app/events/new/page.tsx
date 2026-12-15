import type { Metadata } from 'next'
import { CreateEventWizard } from '@/components/events/CreateEventWizard'
import { requireUser } from '@/server/session'

export const metadata: Metadata = { title: 'Create a Secret Santa' }

export default async function NewEventPage() {
  const user = await requireUser('/events/new')
  return <CreateEventWizard organizerName={user.name} />
}
