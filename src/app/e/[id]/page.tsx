import type { Metadata } from 'next'
import { db } from '@/db'
import { FestiveFrame } from '@/components/participant/FestiveFrame'
import { LinkProblem } from '@/components/participant/LinkProblem'
import { ParticipantView } from '@/components/participant/ParticipantView'
import { AppError, getParticipantView } from '@/server/services'
import { requireUser } from '@/server/session'

export const metadata: Metadata = { title: 'My Secret Santa', robots: { index: false, follow: false } }

/** A signed-in participant's own page for one event. */
export default async function MyEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireUser(`/e/${id}`)
  try {
    const view = await getParticipantView(db, { eventId: id }, user.id)
    return (
      <FestiveFrame>
        <ParticipantView view={view} access={{ eventId: id }} />
      </FestiveFrame>
    )
  } catch (e) {
    if (e instanceof AppError) return <LinkProblem title="Can’t open this event" message={e.message} />
    throw e
  }
}
