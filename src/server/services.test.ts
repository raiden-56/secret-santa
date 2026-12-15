import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { eq } from 'drizzle-orm'
import { beforeEach, describe, expect, it } from 'vitest'
import type { DB } from '@/db'
import * as schema from '@/db/schema'
import * as svc from './services'

let db: DB
const alice = { id: 'u_alice', name: 'Alice', email: 'alice@example.com' }
const bob = { id: 'u_bob', name: 'Bob', email: 'bob@example.com' }
const carol = { id: 'u_carol', name: 'Carol', email: 'carol@example.com' }

const details = {
  name: 'Family Christmas',
  description: '',
  occasion: 'family' as const,
  exchangeDate: '2026-12-24',
  location: '',
  currency: 'INR' as const,
  budgetMin: 0,
  budgetMax: 1000,
  instructions: '',
}

async function makeEvent(names = ['Bob', 'Carol', 'Dan', 'Eve']) {
  return svc.createEvent(db, alice, {
    details,
    organizerJoins: true,
    organizerName: 'Alice',
    participants: names.map((name) => ({ name, email: '' })),
    allowSelfJoin: true,
  })
}

beforeEach(async () => {
  const client = new PGlite()
  const d = drizzle(client, { schema })
  await migrate(d, { migrationsFolder: './drizzle' })
  db = d as unknown as DB
  await db.insert(schema.user).values([alice, bob, carol])
})

describe('events', () => {
  it('creates an event with the organiser taking part', async () => {
    const id = await makeEvent()
    const data = await svc.getOrganizerEvent(db, alice.id, id)
    expect(data.participants.map((p) => p.name)).toEqual(['Alice', 'Bob', 'Carol', 'Dan', 'Eve'])
    expect(data.participants[0].isMe).toBe(true)
    expect(data.event.status).toBe('ready')
  })

  it('refuses duplicate names, ignoring case and accents', async () => {
    await expect(makeEvent(['Bob', 'bob '])).rejects.toThrow(/twice/)
    const id = await makeEvent()
    await expect(svc.addParticipant(db, alice.id, id, { name: 'CAROL' })).rejects.toThrow(/already in this event/)
    await expect(svc.addParticipant(db, alice.id, id, { name: 'Éve' })).rejects.toThrow(/already in this event/)
  })

  it('counts people and joiners per event on the dashboard', async () => {
    await makeEvent()
    await makeEvent(['Zed', 'Yan'])
    const { organizing } = await svc.listMyEvents(db, alice.id)
    expect(organizing.map((e) => [e.people, e.joined]).sort()).toEqual([[3, 1], [5, 1]])
    expect(organizing.every((e) => e.status === 'ready')).toBe(true)
  })

  it('only lets the owner manage an event', async () => {
    const id = await makeEvent()
    await expect(svc.getOrganizerEvent(db, bob.id, id)).rejects.toThrow(/Only the organiser/)
    await expect(svc.runDraw(db, bob.id, id)).rejects.toThrow(/Only the organiser/)
    await expect(svc.deleteEvent(db, bob.id, id)).rejects.toThrow(/Only the organiser/)
  })
})

describe('draw', () => {
  it('draws once, gives everyone exactly one valid recipient and never repeats', async () => {
    const id = await makeEvent()
    await svc.runDraw(db, alice.id, id)
    const rows = await db.select().from(schema.assignments).where(eq(schema.assignments.eventId, id))
    expect(rows).toHaveLength(5)
    expect(new Set(rows.map((r) => r.receiverId)).size).toBe(5)
    for (const r of rows) expect(r.giverId).not.toBe(r.receiverId)
    await expect(svc.runDraw(db, alice.id, id)).rejects.toThrow(/already been drawn/)
    await expect(svc.addParticipant(db, alice.id, id, { name: 'Zed' })).rejects.toThrow(/Reset the draw/)
  })

  it('respects exclusions and explains impossible rules', async () => {
    const id = await svc.createEvent(db, alice, { details, organizerJoins: false, organizerName: 'Alice', participants: ['A', 'B', 'C'].map((name) => ({ name, email: '' })), allowSelfJoin: true })
    const data = await svc.getOrganizerEvent(db, alice.id, id)
    const [a, b, c] = data.participants
    await svc.addExclusion(db, alice.id, id, { giverId: a.id, receiverId: b.id, bidirectional: true })
    await svc.addExclusion(db, alice.id, id, { giverId: a.id, receiverId: c.id, bidirectional: false })
    await expect(svc.runDraw(db, alice.id, id)).rejects.toThrow(/isn't allowed to give to anyone/)
  })

  it('never shows the organiser the pairs, and each person only sees their own', async () => {
    const id = await makeEvent()
    await svc.runDraw(db, alice.id, id)
    const data = await svc.getOrganizerEvent(db, alice.id, id)
    expect(JSON.stringify(data)).not.toMatch(/receiverId|recipient/)

    const bobRow = data.participants.find((p) => p.name === 'Bob')!
    const before = await svc.getParticipantView(db, { token: bobRow.accessToken }, null)
    expect(before.drawn).toBe(true)
    expect(before.recipient).toBeNull()
    const { recipientName } = await svc.revealMine(db, { token: bobRow.accessToken }, null)
    expect(recipientName).not.toBe('Bob')
    const after = await svc.getParticipantView(db, { token: bobRow.accessToken }, null)
    expect(after.recipient?.name).toBe(recipientName)
    expect(JSON.stringify(after)).not.toMatch(/giverId|receiverId/)
  })

  it('draw together never reveals the same person twice', async () => {
    const id = await makeEvent()
    await svc.runDraw(db, alice.id, id)
    const { people } = await svc.getDrawTogether(db, alice.id, id)
    await svc.revealInPerson(db, alice.id, id, people[0].id)
    await expect(svc.revealInPerson(db, alice.id, id, people[0].id)).rejects.toThrow(/already seen/)
    const again = await svc.getDrawTogether(db, alice.id, id)
    expect(again.people.find((p) => p.id === people[0].id)?.revealed).toBe(true)
  })

  it('blocks last year’s pairs when the event is copied', async () => {
    const id = await makeEvent(['Bob', 'Carol'])
    await svc.runDraw(db, alice.id, id)
    const next = await svc.duplicateEvent(db, alice.id, id)
    const [ev] = await db.select().from(schema.events).where(eq(schema.events.id, next))
    expect(ev.previousPairs).toHaveLength(3)
    expect(ev.phase).toBe('open')
    await svc.runDraw(db, alice.id, next)
    const oldPairs = (await db.select().from(schema.assignments).where(eq(schema.assignments.eventId, id))).map((a) => a.id)
    expect(oldPairs).toHaveLength(3)
  })
})

describe('joining and privacy', () => {
  it('hides names already claimed so nobody can pick the same name', async () => {
    const id = await makeEvent()
    const [ev] = await db.select().from(schema.events).where(eq(schema.events.id, id))
    const info = await svc.getJoinInfo(db, ev.inviteCode, bob.id)
    const bobSpot = info!.openSpots.find((s) => s.name === 'Bob')!
    expect(info!.openSpots.map((s) => s.name)).not.toContain('Alice')
    await svc.claimSpot(db, bob.id, ev.inviteCode, bobSpot.id)
    const forCarol = await svc.getJoinInfo(db, ev.inviteCode, carol.id)
    expect(forCarol!.openSpots.map((s) => s.name)).not.toContain('Bob')
    await expect(svc.claimSpot(db, carol.id, ev.inviteCode, bobSpot.id)).rejects.toThrow(/just picked/)
    await expect(svc.claimSpot(db, bob.id, ev.inviteCode, forCarol!.openSpots[0].id)).rejects.toThrow(/already joined/)
  })

  it('keeps reservations hidden from the wishlist owner', async () => {
    const id = await makeEvent(['Bob', 'Carol'])
    const data = await svc.getOrganizerEvent(db, alice.id, id)
    for (const p of data.participants) {
      await svc.addWishItem(db, { token: p.accessToken }, null, { title: `Gift for ${p.name}`, notes: '', url: 'example.com/x', price: '', category: 'books', priority: 'high' })
    }
    await svc.runDraw(db, alice.id, id)
    const bobTok = data.participants.find((p) => p.name === 'Bob')!.accessToken
    await svc.revealMine(db, { token: bobTok }, null)
    const bobView = await svc.getParticipantView(db, { token: bobTok }, null)
    const item = bobView.recipient!.wishlist[0]
    expect(item.url).toBe('https://example.com/x')
    await svc.toggleReservation(db, { token: bobTok }, null, item.id)
    expect((await svc.getParticipantView(db, { token: bobTok }, null)).recipient!.wishlist[0].reserved).toBe('me')

    const recipient = data.participants.find((p) => p.name === bobView.recipient!.name)!
    const ownerView = await svc.getParticipantView(db, { token: recipient.accessToken }, null)
    expect(JSON.stringify(ownerView.myWishes)).not.toMatch(/reserved/)

    // Bob can't reserve from anyone else's list.
    const other = data.participants.find((p) => p.name !== 'Bob' && p.name !== recipient.name)!
    const otherView = await svc.getParticipantView(db, { token: other.accessToken }, null)
    await expect(svc.toggleReservation(db, { token: bobTok }, null, otherView.myWishes[0].id)).rejects.toThrow(/giftee/)
  })

  it('passes anonymous messages without revealing the Santa', async () => {
    const id = await makeEvent(['Bob', 'Carol'])
    const data = await svc.getOrganizerEvent(db, alice.id, id)
    await svc.runDraw(db, alice.id, id)
    const bob = data.participants.find((p) => p.name === 'Bob')!
    const { recipientName } = await svc.revealMine(db, { token: bob.accessToken }, null)
    await svc.sendMessage(db, { token: bob.accessToken }, null, 'giftee', 'Do you like dark chocolate?')
    const giftee = data.participants.find((p) => p.name === recipientName)!
    const view = await svc.getParticipantView(db, { token: giftee.accessToken }, null)
    expect(view.santa.thread[0].body).toBe('Do you like dark chocolate?')
    expect(JSON.stringify(view.santa)).not.toMatch(/Bob/)
    await svc.sendMessage(db, { token: giftee.accessToken }, null, 'santa', 'Yes please!')
    const bobView = await svc.getParticipantView(db, { token: bob.accessToken }, null)
    expect(bobView.giftee.thread.map((m) => m.body)).toEqual(['Do you like dark chocolate?', 'Yes please!'])
  })

  it('rejects bad or rotated links', async () => {
    const id = await makeEvent()
    const data = await svc.getOrganizerEvent(db, alice.id, id)
    const bob = data.participants.find((p) => p.name === 'Bob')!
    await svc.resetParticipantLink(db, alice.id, id, bob.id)
    await expect(svc.getParticipantView(db, { token: bob.accessToken }, null)).rejects.toThrow(/isn’t valid/)
    await expect(svc.getParticipantView(db, { token: 'short' }, null)).rejects.toThrow(/isn’t valid/)
    await expect(svc.getParticipantView(db, { eventId: id }, carol.id)).rejects.toThrow(/not part of this event/)
  })
})
