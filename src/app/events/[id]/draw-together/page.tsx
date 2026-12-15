import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { db } from '@/db'
import { DrawTogether } from '@/components/participant/DrawTogether'
import { AppError, getDrawTogether } from '@/server/services'
import { requireUser } from '@/server/session'

export const metadata: Metadata = { title: 'Draw together' }

export default async function DrawTogetherPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireUser(`/events/${id}/draw-together`)
  let data
  try {
    data = await getDrawTogether(db, user.id, id)
  } catch (e) {
    if (e instanceof AppError) notFound()
    throw e
  }
  return <DrawTogether data={data} />
}
