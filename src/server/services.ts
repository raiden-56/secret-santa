/**
 * Server-side business logic. Every function checks who is asking before it
 * reads or writes, so pages and actions stay thin. Nothing here ever returns
 * the full assignment list: a participant only ever gets their own recipient.
 */
import { randomBytes, randomUUID } from 'node:crypto'
import { and, asc, count, eq, inArray, isNotNull, isNull, ne, sql } from 'drizzle-orm'
import type { DB } from '@/db'
import { assignments, events, exclusions, messages, participants, reservations, user, wishItems, type EventRow, type ParticipantRow, type StoredPair } from '@/db/schema'
import { checkFeasibility, generateAssignments, MIN_PARTICIPANTS, type DrawInput } from '@/lib/draw-engine'
import { normalizeName } from '@/lib/sanitize'
import {
  createEventSchema,
  eventDetailsSchema,
  messageSchema,
  nameSchema,
  participantInputSchema,
  wishItemSchema,
  type CreateEventInput,
  type EventDetailsInput,
  type WishItemInput,
} from '@/lib/schemas'
import type { EventStatus } from '@/lib/types'

type Tx = Parameters<Parameters<DB['transaction']>[0]>[0]
export type Executor = DB | Tx

/** An error whose message is safe and useful to show to the person. */
export class AppError extends Error {
  constructor(
    message: string,
    public code: 'not_found' | 'forbidden' | 'invalid' | 'conflict' = 'invalid',
  ) {
    super(message)
  }
}

const newId = () => randomUUID()
const newToken = () => randomBytes(24).toString('base64url')
const newInviteCode = () => randomBytes(9).toString('base64url')
const MAX_WISH_ITEMS = 30

function parse<T>(schema: { safeParse: (v: unknown) => { success: true; data: T } | { success: false; error: { issues: { message: string }[] } } }, value: unknown): T {
  const r = schema.safeParse(value)
  if (!r.success) throw new AppError(r.error.issues[0]?.message ?? 'Please check the form')
  return r.data
}

function isUniqueViolation(e: unknown): boolean {
  const err = e as { code?: string; cause?: { code?: string } }
  return err?.code === '23505' || err?.cause?.code === '23505'
}

export function eventStatus(e: Pick<EventRow, 'phase' | 'archived'>, participantCount: number): EventStatus {
  if (e.archived) return 'archived'
  if (e.phase === 'completed') return 'completed'
  if (e.phase === 'drawn') return 'drawn'
  return participantCount >= MIN_PARTICIPANTS ? 'ready' : 'open'
}

/* ───────────────────────── Organiser ───────────────────────── */

async function ownedEvent(db: Executor, userId: string, eventId: string): Promise<EventRow> {
  const [event] = await db.select().from(events).where(eq(events.id, eventId)).limit(1)
  if (!event) throw new AppError('This event doesn’t exist or was deleted.', 'not_found')
  if (event.ownerId !== userId) throw new AppError('Only the organiser can do that.', 'forbidden')
  return event
}

async function insertParticipant(db: Executor, eventId: string, input: { name: string; email: string | null; userId?: string | null; isOrganizer?: boolean; joined?: boolean }) {
  const row = {
    id: newId(),
    eventId,
    name: input.name,
    nameKey: normalizeName(input.name),
    email: input.email,
    userId: input.userId ?? null,
    accessToken: newToken(),
    isOrganizer: input.isOrganizer ?? false,
    joinedAt: input.joined ? new Date() : null,
  }
  try {
    await db.insert(participants).values(row)
  } catch (e) {
    if (isUniqueViolation(e)) throw new AppError(`${input.name} is already in this event. Use a different name (for example add an initial).`, 'conflict')
    throw e
  }
  return row
}

export async function createEvent(db: DB, owner: { id: string }, raw: CreateEventInput): Promise<string> {
  const input = parse(createEventSchema, raw)
  const keys = new Set<string>()
  const people = [...(input.organizerJoins ? [{ name: input.organizerName, email: null, me: true }] : []), ...input.participants.map((p) => ({ ...p, me: false }))]
  for (const p of people) {
    const key = normalizeName(p.name)
    if (keys.has(key)) throw new AppError(`${p.name} is on the list twice. Each name can only appear once.`, 'conflict')
    keys.add(key)
  }
  const id = newId()
  const d = input.details
  await db.transaction(async (tx) => {
    await tx.insert(events).values({
      id,
      ownerId: owner.id,
      name: d.name,
      description: d.description,
      occasion: d.occasion,
      exchangeDate: d.exchangeDate,
      location: d.location,
      currency: d.currency,
      budgetMin: d.budgetMin,
      budgetMax: d.budgetMax,
      instructions: d.instructions,
      inviteCode: newInviteCode(),
      allowSelfJoin: input.allowSelfJoin,
    })
    for (const p of people) {
      await insertParticipant(tx, id, { name: p.name, email: p.email, userId: p.me ? owner.id : null, isOrganizer: p.me, joined: p.me })
    }
  })
  return id
}

export async function updateEventDetails(db: Executor, userId: string, eventId: string, raw: EventDetailsInput) {
  await ownedEvent(db, userId, eventId)
  const d = parse(eventDetailsSchema, raw)
  await db.update(events).set(d).where(eq(events.id, eventId))
}

export async function updateEventOptions(db: Executor, userId: string, eventId: string, options: { allowSelfJoin?: boolean; avoidPrevious?: boolean }) {
  const event = await ownedEvent(db, userId, eventId)
  if (options.avoidPrevious !== undefined && event.phase !== 'open') throw new AppError('Reset the draw before changing the rules.')
  const patch: Partial<EventRow> = {}
  if (typeof options.allowSelfJoin === 'boolean') patch.allowSelfJoin = options.allowSelfJoin
  if (typeof options.avoidPrevious === 'boolean') patch.avoidPrevious = options.avoidPrevious
  if (Object.keys(patch).length) await db.update(events).set(patch).where(eq(events.id, eventId))
}

export async function setArchived(db: Executor, userId: string, eventId: string, archived: boolean) {
  await ownedEvent(db, userId, eventId)
  await db.update(events).set({ archived }).where(eq(events.id, eventId))
}

export async function setCompleted(db: Executor, userId: string, eventId: string, completed: boolean) {
  const event = await ownedEvent(db, userId, eventId)
  if (completed && event.phase !== 'drawn') throw new AppError('Draw names before marking the exchange as done.')
  if (!completed && event.phase !== 'completed') return
  await db
    .update(events)
    .set(completed ? { phase: 'completed', completedAt: new Date() } : { phase: 'drawn', completedAt: null })
    .where(eq(events.id, eventId))
}

export async function deleteEvent(db: Executor, userId: string, eventId: string) {
  await ownedEvent(db, userId, eventId)
  await db.delete(events).where(eq(events.id, eventId))
}

export async function rotateInviteCode(db: Executor, userId: string, eventId: string) {
  await ownedEvent(db, userId, eventId)
  await db.update(events).set({ inviteCode: newInviteCode() }).where(eq(events.id, eventId))
}

/** Copies an event for next year: same people, and last year's pairs are blocked. */
export async function duplicateEvent(db: DB, userId: string, eventId: string): Promise<string> {
  const event = await ownedEvent(db, userId, eventId)
  const people = await db.select().from(participants).where(eq(participants.eventId, eventId)).orderBy(asc(participants.createdAt))
  const pairs = await db.select({ giverId: assignments.giverId, receiverId: assignments.receiverId }).from(assignments).where(eq(assignments.eventId, eventId))
  const id = newId()
  const map = new Map<string, string>()
  await db.transaction(async (tx) => {
    const year = new Date().getFullYear()
    const name = /\b20\d\d\b/.test(event.name) ? event.name.replace(/\b20\d\d\b/, String(year + 1)) : `${event.name} (next year)`
    await tx.insert(events).values({
      ...event,
      id,
      name: name.slice(0, 80),
      inviteCode: newInviteCode(),
      phase: 'open',
      archived: false,
      drawnAt: null,
      completedAt: null,
      exchangeDate: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      previousPairs: [],
    })
    for (const p of people) {
      const row = await insertParticipant(tx, id, { name: p.name, email: p.email, userId: p.userId, isOrganizer: p.isOrganizer, joined: Boolean(p.userId) })
      map.set(p.id, row.id)
    }
    const previousPairs: StoredPair[] = pairs
      .filter((p) => map.has(p.giverId) && map.has(p.receiverId))
      .map((p) => ({ giverId: map.get(p.giverId)!, receiverId: map.get(p.receiverId)! }))
    await tx.update(events).set({ previousPairs }).where(eq(events.id, id))
    const ex = await tx.select().from(exclusions).where(eq(exclusions.eventId, eventId))
    for (const x of ex) {
      if (map.has(x.giverId) && map.has(x.receiverId)) {
        await tx.insert(exclusions).values({ id: newId(), eventId: id, giverId: map.get(x.giverId)!, receiverId: map.get(x.receiverId)!, bidirectional: x.bidirectional })
      }
    }
  })
  return id
}

export async function listMyEvents(db: Executor, userId: string) {
  // Drizzle prints ${events.id} unqualified in a single-table select, which
  // inside the subquery would bind to p.id. Name the outer column explicitly.
  const outerId = sql.raw('"events"."id"')
  const owned = await db
    .select({
      event: events,
      people: sql<number>`(select count(*)::int from ${participants} p where p.event_id = ${outerId})`,
      joined: sql<number>`(select count(*)::int from ${participants} p where p.event_id = ${outerId} and (p.user_id is not null or p.joined_at is not null))`,
    })
    .from(events)
    .where(eq(events.ownerId, userId))
    .orderBy(sql`${events.archived} asc, ${events.createdAt} desc`)

  const joined = await db
    .select({ event: events, participantId: participants.id, organizer: user.name })
    .from(participants)
    .innerJoin(events, eq(participants.eventId, events.id))
    .innerJoin(user, eq(events.ownerId, user.id))
    .where(and(eq(participants.userId, userId), ne(events.ownerId, userId)))
    .orderBy(sql`${events.createdAt} desc`)

  return {
    organizing: owned.map((r) => ({ ...publicEvent(r.event), status: eventStatus(r.event, r.people), people: r.people, joined: r.joined })),
    participating: joined.map((r) => ({ ...publicEvent(r.event), status: eventStatus(r.event, 0), organizer: r.organizer })),
  }
}

/** Everything the organiser dashboard needs. Deliberately excludes who-gives-to-whom. */
export async function getOrganizerEvent(db: Executor, userId: string, eventId: string) {
  const event = await ownedEvent(db, userId, eventId)
  const people = await db.select().from(participants).where(eq(participants.eventId, eventId)).orderBy(asc(participants.createdAt))
  const ex = await db.select().from(exclusions).where(eq(exclusions.eventId, eventId)).orderBy(asc(exclusions.createdAt))
  const revealed = await db.select({ giverId: assignments.giverId, revealedAt: assignments.revealedAt }).from(assignments).where(eq(assignments.eventId, eventId))
  const wishCounts = people.length
    ? await db
        .select({ participantId: wishItems.participantId, n: count() })
        .from(wishItems)
        .where(inArray(wishItems.participantId, people.map((p) => p.id)))
        .groupBy(wishItems.participantId)
    : []
  const revealedMap = new Map(revealed.map((r) => [r.giverId, r.revealedAt]))
  const wishMap = new Map(wishCounts.map((w) => [w.participantId, Number(w.n)]))
  const input: DrawInput = {
    participants: people.map((p) => ({ id: p.id, name: p.name })),
    exclusions: ex.map((x) => ({ id: x.id, giverId: x.giverId, receiverId: x.receiverId, bidirectional: x.bidirectional })),
    avoidPrevious: event.avoidPrevious,
    previousPairs: event.previousPairs,
  }
  const ids = new Set(people.map((p) => p.id))
  return {
    event: { ...publicEvent(event), inviteCode: event.inviteCode, allowSelfJoin: event.allowSelfJoin, avoidPrevious: event.avoidPrevious, status: eventStatus(event, people.length) },
    participants: people.map((p) => ({
      id: p.id,
      name: p.name,
      email: p.email,
      accessToken: p.accessToken,
      isOrganizer: p.isOrganizer,
      hasAccount: Boolean(p.userId),
      isMe: p.userId === userId,
      joined: Boolean(p.userId || p.joinedAt),
      lastSeenAt: p.lastSeenAt?.toISOString() ?? null,
      wishCount: wishMap.get(p.id) ?? 0,
      revealed: Boolean(revealedMap.get(p.id)),
    })),
    exclusions: input.exclusions,
    previousPairCount: event.previousPairs.filter((p) => ids.has(p.giverId) && ids.has(p.receiverId)).length,
    feasibility: event.phase === 'open' ? checkFeasibility(input) : { ok: true, issues: [] },
    revealedCount: revealed.filter((r) => r.revealedAt).length,
  }
}

export async function addParticipant(db: Executor, userId: string, eventId: string, raw: { name: string; email?: string }) {
  const event = await ownedEvent(db, userId, eventId)
  if (event.phase !== 'open') throw new AppError('Names are already drawn. Reset the draw to add people.')
  const input = parse(participantInputSchema, { name: raw.name, email: raw.email ?? '' })
  const [{ n }] = await db.select({ n: count() }).from(participants).where(eq(participants.eventId, eventId))
  if (Number(n) >= 200) throw new AppError('An event can have up to 200 people.')
  const row = await insertParticipant(db, eventId, input)
  return row.id
}

export async function updateParticipant(db: Executor, userId: string, eventId: string, participantId: string, raw: { name: string; email?: string }) {
  await ownedEvent(db, userId, eventId)
  const input = parse(participantInputSchema, { name: raw.name, email: raw.email ?? '' })
  try {
    const res = await db
      .update(participants)
      .set({ name: input.name, nameKey: normalizeName(input.name), email: input.email })
      .where(and(eq(participants.id, participantId), eq(participants.eventId, eventId)))
      .returning({ id: participants.id })
    if (!res.length) throw new AppError('That person is no longer in this event.', 'not_found')
  } catch (e) {
    if (isUniqueViolation(e)) throw new AppError(`Someone called ${input.name} is already in this event.`, 'conflict')
    throw e
  }
}

export async function removeParticipant(db: Executor, userId: string, eventId: string, participantId: string) {
  const event = await ownedEvent(db, userId, eventId)
  if (event.phase !== 'open') throw new AppError('Names are already drawn. Reset the draw before removing anyone.')
  await db.delete(participants).where(and(eq(participants.id, participantId), eq(participants.eventId, eventId)))
}

export async function resetParticipantLink(db: Executor, userId: string, eventId: string, participantId: string) {
  await ownedEvent(db, userId, eventId)
  await db
    .update(participants)
    .set({ accessToken: newToken() })
    .where(and(eq(participants.id, participantId), eq(participants.eventId, eventId)))
}

export async function addExclusion(db: Executor, userId: string, eventId: string, raw: { giverId: string; receiverId: string; bidirectional: boolean }) {
  const event = await ownedEvent(db, userId, eventId)
  if (event.phase !== 'open') throw new AppError('Reset the draw before changing the rules.')
  if (raw.giverId === raw.receiverId) throw new AppError('Pick two different people.')
  const people = await db
    .select({ id: participants.id })
    .from(participants)
    .where(and(eq(participants.eventId, eventId), inArray(participants.id, [raw.giverId, raw.receiverId])))
  if (people.length !== 2) throw new AppError('Pick two people from this event.')
  const existing = await db.select().from(exclusions).where(eq(exclusions.eventId, eventId))
  const dup = existing.some(
    (x) =>
      (x.giverId === raw.giverId && x.receiverId === raw.receiverId) || (x.bidirectional && x.giverId === raw.receiverId && x.receiverId === raw.giverId),
  )
  if (dup) throw new AppError('That rule already exists.', 'conflict')
  await db.insert(exclusions).values({ id: newId(), eventId, giverId: raw.giverId, receiverId: raw.receiverId, bidirectional: Boolean(raw.bidirectional) })
}

export async function removeExclusion(db: Executor, userId: string, eventId: string, exclusionId: string) {
  const event = await ownedEvent(db, userId, eventId)
  if (event.phase !== 'open') throw new AppError('Reset the draw before changing the rules.')
  await db.delete(exclusions).where(and(eq(exclusions.id, exclusionId), eq(exclusions.eventId, eventId)))
}

/** Draws names once, atomically. Refuses if names were already drawn. */
export async function runDraw(db: DB, userId: string, eventId: string) {
  return db.transaction(async (tx) => {
    // Lock the event row so two clicks can't both draw.
    const [locked] = await tx.select().from(events).where(eq(events.id, eventId)).for('update')
    if (!locked) throw new AppError('This event doesn’t exist.', 'not_found')
    if (locked.ownerId !== userId) throw new AppError('Only the organiser can draw names.', 'forbidden')
    if (locked.phase !== 'open') throw new AppError('Names have already been drawn for this event.', 'conflict')
    const people = await tx.select({ id: participants.id, name: participants.name }).from(participants).where(eq(participants.eventId, eventId))
    const ex = await tx.select().from(exclusions).where(eq(exclusions.eventId, eventId))
    const result = generateAssignments({
      participants: people,
      exclusions: ex.map((x) => ({ id: x.id, giverId: x.giverId, receiverId: x.receiverId, bidirectional: x.bidirectional })),
      avoidPrevious: locked.avoidPrevious,
      previousPairs: locked.previousPairs,
    })
    if (!result.ok) throw new AppError(result.issues[0]?.message ?? 'These rules make a draw impossible.')
    await tx.insert(assignments).values(result.assignments.map((a) => ({ id: newId(), eventId, giverId: a.giverId, receiverId: a.receiverId })))
    await tx.update(events).set({ phase: 'drawn', drawnAt: new Date() }).where(eq(events.id, eventId))
    return { count: result.assignments.length }
  })
}

export async function resetDraw(db: DB, userId: string, eventId: string) {
  await ownedEvent(db, userId, eventId)
  await db.transaction(async (tx) => {
    await tx.delete(messages).where(eq(messages.eventId, eventId))
    await tx.delete(assignments).where(eq(assignments.eventId, eventId))
    // The next draw gives everyone a new Santa, so what the old one planned to buy no longer counts.
    const wishes = tx
      .select({ id: wishItems.id })
      .from(wishItems)
      .innerJoin(participants, eq(wishItems.participantId, participants.id))
      .where(eq(participants.eventId, eventId))
    await tx.delete(reservations).where(inArray(reservations.wishItemId, wishes))
    await tx.update(events).set({ phase: 'open', drawnAt: null, completedAt: null }).where(eq(events.id, eventId))
  })
}

/** "Draw together" on one phone: list of people who haven't looked yet. */
export async function getDrawTogether(db: Executor, userId: string, eventId: string) {
  const event = await ownedEvent(db, userId, eventId)
  const rows = await db
    .select({ id: participants.id, name: participants.name, revealedAt: assignments.revealedAt })
    .from(participants)
    .leftJoin(assignments, and(eq(assignments.giverId, participants.id), eq(assignments.eventId, eventId)))
    .where(eq(participants.eventId, eventId))
    .orderBy(asc(participants.name))
  return { event: publicEvent(event), drawn: event.phase !== 'open', people: rows.map((r) => ({ id: r.id, name: r.name, revealed: Boolean(r.revealedAt) })) }
}

export async function revealInPerson(db: DB, userId: string, eventId: string, participantId: string) {
  const event = await ownedEvent(db, userId, eventId)
  if (event.phase === 'open') throw new AppError('Draw names first.')
  return db.transaction(async (tx) => {
    const [row] = await tx
      .select({ assignmentId: assignments.id, revealedAt: assignments.revealedAt, receiverId: assignments.receiverId })
      .from(assignments)
      .where(and(eq(assignments.eventId, eventId), eq(assignments.giverId, participantId)))
      .for('update')
    if (!row) throw new AppError('That person isn’t part of this draw.', 'not_found')
    if (row.revealedAt) throw new AppError('That person has already seen their match.', 'conflict')
    const [receiver] = await tx.select({ name: participants.name }).from(participants).where(eq(participants.id, row.receiverId))
    await tx.update(assignments).set({ revealedAt: new Date() }).where(eq(assignments.id, row.assignmentId))
    return { recipientName: receiver.name }
  })
}

/* ───────────────────────── Joining ───────────────────────── */

export function publicEvent(e: EventRow) {
  return {
    id: e.id,
    name: e.name,
    description: e.description,
    occasion: e.occasion,
    exchangeDate: e.exchangeDate,
    location: e.location,
    currency: e.currency,
    budgetMin: e.budgetMin,
    budgetMax: e.budgetMax,
    instructions: e.instructions,
    phase: e.phase,
    archived: e.archived,
    drawnAt: e.drawnAt?.toISOString() ?? null,
    createdAt: e.createdAt.toISOString(),
  }
}
export type PublicEvent = ReturnType<typeof publicEvent>

/**
 * A name can be picked with the invite link only while nobody has used it. `joinedAt` is also set
 * by a personal link, and claiming such a name would show that person's match to someone else.
 */
const isUnused = (p: Pick<ParticipantRow, 'userId' | 'joinedAt'>) => !p.userId && !p.joinedAt

export async function getJoinInfo(db: Executor, code: string, userId: string | null) {
  const [event] = await db.select().from(events).where(eq(events.inviteCode, code)).limit(1)
  if (!event || event.archived) return null
  const [owner] = await db.select({ name: user.name }).from(user).where(eq(user.id, event.ownerId))
  const people = await db
    .select({ id: participants.id, name: participants.name, userId: participants.userId, joinedAt: participants.joinedAt })
    .from(participants)
    .where(eq(participants.eventId, event.id))
    .orderBy(asc(participants.name))
  const mine = userId ? people.find((p) => p.userId === userId) : undefined
  return {
    event: publicEvent(event),
    organizer: owner?.name ?? 'The organiser',
    alreadyJoined: Boolean(mine),
    // Names already in use are hidden, so nobody can pick the same name twice.
    openSpots: people.filter(isUnused).map((p) => ({ id: p.id, name: p.name })),
    joinedCount: people.filter((p) => !isUnused(p)).length,
    total: people.length,
    canSelfJoin: event.allowSelfJoin && event.phase === 'open',
  }
}

async function eventByCode(db: Executor, code: string) {
  const [event] = await db.select().from(events).where(eq(events.inviteCode, code)).limit(1)
  if (!event || event.archived) throw new AppError('This invite link is no longer valid. Ask the organiser for a new one.', 'not_found')
  return event
}

async function ensureNotJoined(db: Executor, eventId: string, userId: string) {
  const [existing] = await db
    .select({ id: participants.id })
    .from(participants)
    .where(and(eq(participants.eventId, eventId), eq(participants.userId, userId)))
  if (existing) throw new AppError('You’ve already joined this event.', 'conflict')
}

export async function claimSpot(db: DB, userId: string, code: string, participantId: string) {
  const event = await eventByCode(db, code)
  await ensureNotJoined(db, event.id, userId)
  const res = await db
    .update(participants)
    .set({ userId, joinedAt: new Date() })
    .where(and(eq(participants.id, participantId), eq(participants.eventId, event.id), isNull(participants.userId), isNull(participants.joinedAt)))
    .returning({ id: participants.id })
  if (!res.length) throw new AppError('Someone has just picked that name. If it’s yours, open your personal link, or ask the organiser for it.', 'conflict')
  return event.id
}

/** Adds an account to a name that is used through its personal link. Having the link is the proof. */
export async function linkAccount(db: DB, userId: string, token: string) {
  const { me, event } = await resolveParticipant(db, { token }, userId)
  if (me.userId === userId) return event.id
  if (me.userId) throw new AppError('This name is already linked to another account.', 'conflict')
  await ensureNotJoined(db, event.id, userId)
  const res = await db
    .update(participants)
    .set({ userId, joinedAt: me.joinedAt ?? new Date() })
    .where(and(eq(participants.id, me.id), eq(participants.accessToken, token), isNull(participants.userId)))
    .returning({ id: participants.id })
  if (!res.length) throw new AppError('This name is already linked to another account.', 'conflict')
  return event.id
}

export async function selfJoin(db: DB, me: { id: string; email: string }, code: string, rawName: string) {
  const event = await eventByCode(db, code)
  if (!event.allowSelfJoin) throw new AppError('The organiser adds people to this event. Pick your name from the list or ask them to add you.')
  if (event.phase !== 'open') throw new AppError('Names have already been drawn, so new people can’t join.')
  await ensureNotJoined(db, event.id, me.id)
  const name = parse(nameSchema, rawName)
  await insertParticipant(db, event.id, { name, email: me.email, userId: me.id, joined: true })
  return event.id
}

/* ───────────────────────── Participant ───────────────────────── */

export type ParticipantAccess = { token: string } | { eventId: string }

/** Finds the participant for a personal link, or for the signed-in user in an event. */
export async function resolveParticipant(db: Executor, access: ParticipantAccess, userId: string | null): Promise<{ me: ParticipantRow; event: EventRow }> {
  let me: ParticipantRow | undefined
  if ('token' in access) {
    if (typeof access.token !== 'string' || access.token.length < 20) throw new AppError('This link isn’t valid.', 'not_found')
    ;[me] = await db.select().from(participants).where(eq(participants.accessToken, access.token)).limit(1)
    if (!me) throw new AppError('This link isn’t valid any more. Ask the organiser for your new link.', 'not_found')
  } else {
    if (!userId) throw new AppError('Sign in to see this event.', 'forbidden')
    ;[me] = await db
      .select()
      .from(participants)
      .where(and(eq(participants.eventId, access.eventId), eq(participants.userId, userId)))
      .limit(1)
    if (!me) throw new AppError('You’re not part of this event.', 'not_found')
  }
  const [event] = await db.select().from(events).where(eq(events.id, me.eventId)).limit(1)
  if (!event) throw new AppError('This event was deleted.', 'not_found')
  return { me, event }
}

async function wishlistFor(db: Executor, participantId: string) {
  return db.select().from(wishItems).where(eq(wishItems.participantId, participantId)).orderBy(asc(wishItems.createdAt))
}

const toWish = (w: typeof wishItems.$inferSelect) => ({
  id: w.id,
  title: w.title,
  notes: w.notes,
  url: w.url,
  price: w.price,
  category: w.category,
  priority: w.priority,
})
export type WishView = ReturnType<typeof toWish>

export async function getParticipantView(db: Executor, access: ParticipantAccess, userId: string | null) {
  const { me, event } = await resolveParticipant(db, access, userId)
  await db
    .update(participants)
    .set({ lastSeenAt: new Date(), joinedAt: me.joinedAt ?? new Date() })
    .where(eq(participants.id, me.id))

  const [owner] = await db.select({ name: user.name }).from(user).where(eq(user.id, event.ownerId))
  const [{ n: peopleCount }] = await db.select({ n: count() }).from(participants).where(eq(participants.eventId, event.id))
  const [viewer] = userId
    ? await db.select({ id: participants.id }).from(participants).where(and(eq(participants.eventId, event.id), eq(participants.userId, userId))).limit(1)
    : []
  const myWishes = (await wishlistFor(db, me.id)).map(toWish)

  const [mine] = await db
    .select()
    .from(assignments)
    .where(and(eq(assignments.eventId, event.id), eq(assignments.giverId, me.id)))
    .limit(1)

  let recipient: null | { name: string; wishlist: Array<WishView & { reserved: 'me' | 'other' | null }> } = null
  if (mine?.revealedAt) {
    const [r] = await db.select({ id: participants.id, name: participants.name }).from(participants).where(eq(participants.id, mine.receiverId))
    const items = await wishlistFor(db, r.id)
    const res = items.length
      ? await db.select().from(reservations).where(inArray(reservations.wishItemId, items.map((i) => i.id)))
      : []
    const byItem = new Map(res.map((x) => [x.wishItemId, x.reservedBy]))
    recipient = {
      name: r.name,
      wishlist: items.map((i) => ({ ...toWish(i), reserved: byItem.has(i.id) ? (byItem.get(i.id) === me.id ? 'me' : 'other') : null })),
    }
  }

  // Messages: the thread with my giftee (I'm the Santa) and with my own Santa (anonymous to me).
  const [santaPair] = await db
    .select({ giverId: assignments.giverId })
    .from(assignments)
    .where(and(eq(assignments.eventId, event.id), eq(assignments.receiverId, me.id)))
    .limit(1)
  const toGiftee =
    mine?.revealedAt
      ? await db
          .select()
          .from(messages)
          .where(and(eq(messages.eventId, event.id), eq(messages.giverId, me.id), eq(messages.receiverId, mine.receiverId)))
          .orderBy(asc(messages.createdAt))
      : []
  const fromSanta = santaPair
    ? await db
        .select()
        .from(messages)
        .where(and(eq(messages.eventId, event.id), eq(messages.giverId, santaPair.giverId), eq(messages.receiverId, me.id)))
        .orderBy(asc(messages.createdAt))
    : []
  const msg = (m: typeof messages.$inferSelect, mineFlag: boolean) => ({ id: m.id, body: m.body, at: m.createdAt.toISOString(), mine: mineFlag })

  return {
    event: publicEvent(event),
    organizer: owner?.name ?? 'The organiser',
    peopleCount: Number(peopleCount),
    me: { id: me.id, name: me.name, isOrganizer: me.isOrganizer, hasAccount: Boolean(me.userId) },
    isOwner: Boolean(userId && userId === event.ownerId),
    /** Signed in on a personal link that has no account yet, and not already in this event. */
    canLinkAccount: Boolean('token' in access && userId && !me.userId && !viewer),
    myWishes,
    drawn: Boolean(mine),
    revealed: Boolean(mine?.revealedAt),
    recipient,
    giftee: { thread: toGiftee.map((m) => msg(m, m.fromGiver)) },
    santa: { exists: Boolean(santaPair), thread: fromSanta.map((m) => msg(m, !m.fromGiver)) },
  }
}
export type ParticipantView = Awaited<ReturnType<typeof getParticipantView>>

export async function revealMine(db: Executor, access: ParticipantAccess, userId: string | null) {
  const { me, event } = await resolveParticipant(db, access, userId)
  const [mine] = await db
    .select()
    .from(assignments)
    .where(and(eq(assignments.eventId, event.id), eq(assignments.giverId, me.id)))
    .limit(1)
  if (!mine) throw new AppError('Names haven’t been drawn yet. Check back soon!')
  if (!mine.revealedAt) await db.update(assignments).set({ revealedAt: new Date() }).where(eq(assignments.id, mine.id))
  const [r] = await db.select({ name: participants.name }).from(participants).where(eq(participants.id, mine.receiverId))
  return { recipientName: r.name }
}

export async function addWishItem(db: Executor, access: ParticipantAccess, userId: string | null, raw: WishItemInput) {
  const { me, event } = await resolveParticipant(db, access, userId)
  if (event.phase === 'completed') throw new AppError('This exchange is finished.')
  const input = parse(wishItemSchema, raw)
  const [{ n }] = await db.select({ n: count() }).from(wishItems).where(eq(wishItems.participantId, me.id))
  if (Number(n) >= MAX_WISH_ITEMS) throw new AppError(`You can add up to ${MAX_WISH_ITEMS} ideas.`)
  await db.insert(wishItems).values({ id: newId(), participantId: me.id, ...input })
}

export async function updateWishItem(db: Executor, access: ParticipantAccess, userId: string | null, itemId: string, raw: WishItemInput) {
  const { me } = await resolveParticipant(db, access, userId)
  const input = parse(wishItemSchema, raw)
  const res = await db
    .update(wishItems)
    .set(input)
    .where(and(eq(wishItems.id, itemId), eq(wishItems.participantId, me.id)))
    .returning({ id: wishItems.id })
  if (!res.length) throw new AppError('That idea was already removed.', 'not_found')
}

export async function deleteWishItem(db: Executor, access: ParticipantAccess, userId: string | null, itemId: string) {
  const { me } = await resolveParticipant(db, access, userId)
  await db.delete(wishItems).where(and(eq(wishItems.id, itemId), eq(wishItems.participantId, me.id)))
}

async function myRecipientId(db: Executor, eventId: string, meId: string) {
  const [mine] = await db
    .select()
    .from(assignments)
    .where(and(eq(assignments.eventId, eventId), eq(assignments.giverId, meId), isNotNull(assignments.revealedAt)))
    .limit(1)
  return mine?.receiverId ?? null
}

/** Marks an item on my giftee's wishlist as "I'm getting this" (or releases it). */
export async function toggleReservation(db: Executor, access: ParticipantAccess, userId: string | null, itemId: string) {
  const { me, event } = await resolveParticipant(db, access, userId)
  const recipientId = await myRecipientId(db, event.id, me.id)
  if (!recipientId) throw new AppError('Reveal your person first.')
  const [item] = await db.select().from(wishItems).where(eq(wishItems.id, itemId)).limit(1)
  if (!item || item.participantId !== recipientId) throw new AppError('You can only reserve gifts on your giftee’s list.', 'forbidden')
  const [existing] = await db.select().from(reservations).where(eq(reservations.wishItemId, itemId)).limit(1)
  if (existing && existing.reservedBy !== me.id) throw new AppError('Someone else is already getting this one.', 'conflict')
  if (existing) {
    await db.delete(reservations).where(eq(reservations.wishItemId, itemId))
    return { reserved: false }
  }
  try {
    await db.insert(reservations).values({ wishItemId: itemId, reservedBy: me.id })
  } catch (e) {
    if (isUniqueViolation(e)) throw new AppError('Someone else is already getting this one.', 'conflict')
    throw e
  }
  return { reserved: true }
}

/** Anonymous notes: Santa → giftee shows as "Your Secret Santa"; replies go back without revealing anything. */
export async function sendMessage(db: Executor, access: ParticipantAccess, userId: string | null, to: 'giftee' | 'santa', rawBody: string) {
  const { me, event } = await resolveParticipant(db, access, userId)
  if (event.phase === 'open') throw new AppError('Messages open once names are drawn.')
  const body = parse(messageSchema, rawBody)
  let giverId: string
  let receiverId: string
  if (to === 'giftee') {
    const r = await myRecipientId(db, event.id, me.id)
    if (!r) throw new AppError('Reveal your person first.')
    giverId = me.id
    receiverId = r
  } else {
    const [s] = await db
      .select({ giverId: assignments.giverId })
      .from(assignments)
      .where(and(eq(assignments.eventId, event.id), eq(assignments.receiverId, me.id)))
      .limit(1)
    if (!s) throw new AppError('No Secret Santa to reply to yet.')
    giverId = s.giverId
    receiverId = me.id
  }
  const [{ n }] = await db
    .select({ n: count() })
    .from(messages)
    .where(and(eq(messages.eventId, event.id), eq(messages.giverId, giverId), eq(messages.receiverId, receiverId)))
  if (Number(n) >= 200) throw new AppError('This conversation is full.')
  await db.insert(messages).values({ id: newId(), eventId: event.id, giverId, receiverId, fromGiver: to === 'giftee', body })
}

/** Leaves an event the user joined (only before the draw). */
export async function leaveEvent(db: Executor, userId: string, eventId: string) {
  const { me, event } = await resolveParticipant(db, { eventId }, userId)
  if (event.phase !== 'open') throw new AppError('Names are already drawn. Ask the organiser if you can’t take part.')
  await db.update(participants).set({ userId: null, joinedAt: null }).where(eq(participants.id, me.id))
}

/* ───────────────────────── Demo ───────────────────────── */

export async function createDemoEvent(db: DB, owner: { id: string; name: string }) {
  const year = new Date().getFullYear()
  const id = await createEvent(db, owner, {
    details: {
      name: `North Pole Office Party ${year}`,
      description: 'Our yearly gift swap. Keep it fun, keep it secret!',
      occasion: 'office',
      exchangeDate: `${year}-12-23`,
      location: 'Break room, 4th floor',
      currency: 'INR',
      budgetMin: 500,
      budgetMax: 1500,
      instructions: 'Wrap your gift and add a name tag. Bring it by 4pm.',
    },
    organizerJoins: true,
    organizerName: owner.name,
    participants: ['Aanya Sharma', 'Rohan Mehta', 'Kabir Singh', 'Meera Iyer', 'Dev Patel', 'Isha Nair', 'Arjun Rao'].map((name) => ({ name, email: '' })),
    allowSelfJoin: true,
  })
  return id
}
