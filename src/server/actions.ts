'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/db'
import { emailEnabled, emailLayout, sendEmail } from '@/lib/email'
import { siteOrigin } from '@/lib/site'
import type { CreateEventInput, EventDetailsInput, WishItemInput } from '@/lib/schemas'
import * as svc from './services'
import { getUser } from './session'

export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; error: string }

async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() }
  } catch (e) {
    if (e instanceof svc.AppError) return { ok: false, error: e.message }
    console.error('Action failed:', e instanceof Error ? e.message : 'unknown error')
    return { ok: false, error: 'Something went wrong on our side. Please try again.' }
  }
}

async function signedIn() {
  const u = await getUser()
  if (!u) throw new svc.AppError('Please sign in again.', 'forbidden')
  return u
}

const refreshEvent = (eventId: string) => {
  revalidatePath(`/events/${eventId}`)
  revalidatePath('/dashboard')
}

/* Organiser */

export async function createEventAction(input: CreateEventInput) {
  return run(async () => {
    const u = await signedIn()
    const id = await svc.createEvent(db, u, input)
    revalidatePath('/dashboard')
    return { id }
  })
}

export async function createDemoAction() {
  return run(async () => {
    const u = await signedIn()
    const id = await svc.createDemoEvent(db, u)
    revalidatePath('/dashboard')
    return { id }
  })
}

export async function updateDetailsAction(eventId: string, details: EventDetailsInput) {
  return run(async () => {
    await svc.updateEventDetails(db, (await signedIn()).id, eventId, details)
    refreshEvent(eventId)
    return null
  })
}

export async function updateOptionsAction(eventId: string, options: { allowSelfJoin?: boolean; avoidPrevious?: boolean }) {
  return run(async () => {
    await svc.updateEventOptions(db, (await signedIn()).id, eventId, options)
    refreshEvent(eventId)
    return null
  })
}

export async function archiveAction(eventId: string, archived: boolean) {
  return run(async () => {
    await svc.setArchived(db, (await signedIn()).id, eventId, archived)
    refreshEvent(eventId)
    return null
  })
}

export async function completeAction(eventId: string, completed: boolean) {
  return run(async () => {
    await svc.setCompleted(db, (await signedIn()).id, eventId, completed)
    refreshEvent(eventId)
    return null
  })
}

export async function deleteEventAction(eventId: string) {
  return run(async () => {
    await svc.deleteEvent(db, (await signedIn()).id, eventId)
    revalidatePath('/dashboard')
    return null
  })
}

export async function duplicateEventAction(eventId: string) {
  return run(async () => {
    const id = await svc.duplicateEvent(db, (await signedIn()).id, eventId)
    revalidatePath('/dashboard')
    return { id }
  })
}

export async function rotateInviteAction(eventId: string) {
  return run(async () => {
    await svc.rotateInviteCode(db, (await signedIn()).id, eventId)
    refreshEvent(eventId)
    return null
  })
}

export async function addParticipantAction(eventId: string, input: { name: string; email?: string }) {
  return run(async () => {
    await svc.addParticipant(db, (await signedIn()).id, eventId, input)
    refreshEvent(eventId)
    return null
  })
}

export async function updateParticipantAction(eventId: string, participantId: string, input: { name: string; email?: string }) {
  return run(async () => {
    await svc.updateParticipant(db, (await signedIn()).id, eventId, participantId, input)
    refreshEvent(eventId)
    return null
  })
}

export async function removeParticipantAction(eventId: string, participantId: string) {
  return run(async () => {
    await svc.removeParticipant(db, (await signedIn()).id, eventId, participantId)
    refreshEvent(eventId)
    return null
  })
}

export async function resetLinkAction(eventId: string, participantId: string) {
  return run(async () => {
    await svc.resetParticipantLink(db, (await signedIn()).id, eventId, participantId)
    refreshEvent(eventId)
    return null
  })
}

export async function addExclusionAction(eventId: string, input: { giverId: string; receiverId: string; bidirectional: boolean }) {
  return run(async () => {
    await svc.addExclusion(db, (await signedIn()).id, eventId, input)
    refreshEvent(eventId)
    return null
  })
}

export async function removeExclusionAction(eventId: string, exclusionId: string) {
  return run(async () => {
    await svc.removeExclusion(db, (await signedIn()).id, eventId, exclusionId)
    refreshEvent(eventId)
    return null
  })
}

export async function drawAction(eventId: string) {
  return run(async () => {
    const r = await svc.runDraw(db, (await signedIn()).id, eventId)
    refreshEvent(eventId)
    return r
  })
}

export async function resetDrawAction(eventId: string) {
  return run(async () => {
    await svc.resetDraw(db, (await signedIn()).id, eventId)
    refreshEvent(eventId)
    return null
  })
}

export async function revealInPersonAction(eventId: string, participantId: string) {
  return run(async () => {
    const r = await svc.revealInPerson(db, (await signedIn()).id, eventId, participantId)
    refreshEvent(eventId)
    return r
  })
}

/** Emails each participant who has an email address their personal link. */
export async function emailInvitesAction(eventId: string) {
  return run(async () => {
    if (!emailEnabled()) throw new svc.AppError('Email isn’t set up on this site. Share the links instead.')
    const u = await signedIn()
    const data = await svc.getOrganizerEvent(db, u.id, eventId)
    const origin = await siteOrigin()
    let sent = 0
    for (const p of data.participants) {
      if (!p.email || p.isMe) continue
      const ok = await sendEmail(
        p.email,
        `You’re invited to ${data.event.name} 🎁`,
        emailLayout(
          `${u.name} invited you to a Secret Santa`,
          [
            `Hi ${p.name}, you’re part of “${data.event.name}”.`,
            data.event.phase === 'open' ? 'Add a few gift ideas now. Once names are drawn, the same link shows you who you’re buying for.' : 'Names have been drawn! Open your link to find out who you’re buying for.',
            'This link is personal. Please don’t forward it.',
          ],
          { label: 'Open my Secret Santa', url: `${origin}/p/${p.accessToken}` },
        ),
      )
      if (ok) sent++
    }
    return { sent }
  })
}

/* Joining */

export async function claimSpotAction(code: string, participantId: string) {
  return run(async () => {
    const eventId = await svc.claimSpot(db, (await signedIn()).id, code, participantId)
    revalidatePath('/dashboard')
    return { eventId }
  })
}

export async function linkAccountAction(token: string) {
  return run(async () => {
    const eventId = await svc.linkAccount(db, (await signedIn()).id, token)
    revalidatePath('/dashboard')
    return { eventId }
  })
}

export async function selfJoinAction(code: string, name: string) {
  return run(async () => {
    const eventId = await svc.selfJoin(db, await signedIn(), code, name)
    revalidatePath('/dashboard')
    return { eventId }
  })
}

export async function leaveEventAction(eventId: string) {
  return run(async () => {
    await svc.leaveEvent(db, (await signedIn()).id, eventId)
    revalidatePath('/dashboard')
    return null
  })
}

/* Participant (personal link or signed-in) */

async function viewer() {
  return (await getUser())?.id ?? null
}

export async function revealMineAction(access: svc.ParticipantAccess) {
  return run(async () => svc.revealMine(db, access, await viewer()))
}

export async function addWishAction(access: svc.ParticipantAccess, input: WishItemInput) {
  return run(async () => {
    await svc.addWishItem(db, access, await viewer(), input)
    return null
  })
}

export async function updateWishAction(access: svc.ParticipantAccess, itemId: string, input: WishItemInput) {
  return run(async () => {
    await svc.updateWishItem(db, access, await viewer(), itemId, input)
    return null
  })
}

export async function deleteWishAction(access: svc.ParticipantAccess, itemId: string) {
  return run(async () => {
    await svc.deleteWishItem(db, access, await viewer(), itemId)
    return null
  })
}

export async function toggleReservationAction(access: svc.ParticipantAccess, itemId: string) {
  return run(async () => svc.toggleReservation(db, access, await viewer(), itemId))
}

export async function sendMessageAction(access: svc.ParticipantAccess, to: 'giftee' | 'santa', body: string) {
  return run(async () => {
    await svc.sendMessage(db, access, await viewer(), to, body)
    return null
  })
}

export async function getParticipantViewAction(access: svc.ParticipantAccess) {
  return run(async () => svc.getParticipantView(db, access, await viewer()))
}
