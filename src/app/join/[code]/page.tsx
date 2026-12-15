import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { db } from '@/db'
import { JoinEvent } from '@/components/participant/JoinEvent'
import { LinkProblem } from '@/components/participant/LinkProblem'
import { FestiveFrame } from '@/components/participant/FestiveFrame'
import { getJoinInfo } from '@/server/services'
import { getUser } from '@/server/session'

export const metadata: Metadata = { title: 'Join a Secret Santa', robots: { index: false, follow: false } }

export default async function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const user = await getUser()
  const info = await getJoinInfo(db, code, user?.id ?? null)
  if (!info) return <LinkProblem title="This invite link has expired" message="The organiser may have made a new link. Ask them to send it again." />
  if (info.alreadyJoined) redirect(`/e/${info.event.id}`)
  return (
    <FestiveFrame>
      <JoinEvent code={code} info={info} user={user ? { name: user.name } : null} />
    </FestiveFrame>
  )
}
