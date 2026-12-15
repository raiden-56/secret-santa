import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { db } from '@/db'
import { OrganizerDashboard } from '@/components/organizer/OrganizerDashboard'
import { emailEnabled } from '@/lib/email'
import { siteOrigin } from '@/lib/site'
import { AppError, getOrganizerEvent } from '@/server/services'
import { requireUser } from '@/server/session'

export const metadata: Metadata = { title: 'Event dashboard' }

export default async function EventPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const { id } = await params
  const { created } = await searchParams
  const user = await requireUser(`/events/${id}`)
  let data
  try {
    data = await getOrganizerEvent(db, user.id, id)
  } catch (e) {
    if (e instanceof AppError && e.code === 'forbidden') redirect(`/e/${id}`)
    if (e instanceof AppError) notFound()
    throw e
  }
  return <OrganizerDashboard data={data} origin={await siteOrigin()} emailOn={emailEnabled()} justCreated={created === '1'} />
}
