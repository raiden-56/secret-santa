import type { Metadata } from 'next'
import { db } from '@/db'
import { FestiveFrame } from '@/components/participant/FestiveFrame'
import { LinkProblem } from '@/components/participant/LinkProblem'
import { ParticipantView } from '@/components/participant/ParticipantView'
import { AppError, getParticipantView } from '@/server/services'
import { getUser } from '@/server/session'

export const metadata: Metadata = { title: 'Your Secret Santa', robots: { index: false, follow: false } }

/** Personal link for people without an account. The token in the URL is the key. */
export default async function PersonalLinkPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const user = await getUser()
  try {
    const view = await getParticipantView(db, { token }, user?.id ?? null)
    return (
      <FestiveFrame>
        <ParticipantView view={view} access={{ token }} />
      </FestiveFrame>
    )
  } catch (e) {
    if (e instanceof AppError) return <LinkProblem title="This link doesn’t work" message={e.message} />
    throw e
  }
}
