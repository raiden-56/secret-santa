import { relations } from 'drizzle-orm'
import { boolean, index, integer, jsonb, pgTable, real, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core'

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' })
const createdAt = () => ts('created_at').notNull().defaultNow()
const updatedAt = () =>
  ts('updated_at')
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date())

/* ───────────── Accounts (tables used by Better Auth) ───────────── */

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

export const session = pgTable(
  'session',
  {
    id: text('id').primaryKey(),
    expiresAt: ts('expires_at').notNull(),
    token: text('token').notNull().unique(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
  },
  (t) => [index('session_user_idx').on(t.userId)],
)

export const account = pgTable(
  'account',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: ts('access_token_expires_at'),
    refreshTokenExpiresAt: ts('refresh_token_expires_at'),
    scope: text('scope'),
    password: text('password'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('account_user_idx').on(t.userId)],
)

export const verification = pgTable(
  'verification',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: ts('expires_at').notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('verification_identifier_idx').on(t.identifier)],
)

/* ───────────── Secret Santa ───────────── */

export type StoredPair = { giverId: string; receiverId: string }

export const events = pgTable(
  'events',
  {
    id: text('id').primaryKey(),
    ownerId: text('owner_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    description: text('description').notNull().default(''),
    occasion: text('occasion').notNull().default('christmas'),
    /** yyyy-MM-dd, or null when not decided */
    exchangeDate: text('exchange_date'),
    location: text('location').notNull().default(''),
    currency: text('currency').notNull().default('INR'),
    budgetMin: integer('budget_min').notNull().default(0),
    budgetMax: integer('budget_max').notNull().default(0),
    instructions: text('instructions').notNull().default(''),
    /** Public code in the shareable join link. */
    inviteCode: text('invite_code').notNull().unique(),
    allowSelfJoin: boolean('allow_self_join').notNull().default(true),
    avoidPrevious: boolean('avoid_previous').notNull().default(true),
    previousPairs: jsonb('previous_pairs').$type<StoredPair[]>().notNull().default([]),
    phase: text('phase', { enum: ['open', 'drawn', 'completed'] })
      .notNull()
      .default('open'),
    archived: boolean('archived').notNull().default(false),
    drawnAt: ts('drawn_at'),
    completedAt: ts('completed_at'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('events_owner_idx').on(t.ownerId)],
)

export const participants = pgTable(
  'participants',
  {
    id: text('id').primaryKey(),
    eventId: text('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    /** Normalised name, used to stop the same person being added twice. */
    nameKey: text('name_key').notNull(),
    email: text('email'),
    /** Set when a signed-in user claims this spot. */
    userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
    /** Secret for the personal no-account link. Only shown to the organiser. */
    accessToken: text('access_token').notNull().unique(),
    isOrganizer: boolean('is_organizer').notNull().default(false),
    joinedAt: ts('joined_at'),
    lastSeenAt: ts('last_seen_at'),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex('participants_event_name_uq').on(t.eventId, t.nameKey),
    uniqueIndex('participants_event_user_uq').on(t.eventId, t.userId),
    index('participants_user_idx').on(t.userId),
  ],
)

export const exclusions = pgTable(
  'exclusions',
  {
    id: text('id').primaryKey(),
    eventId: text('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    giverId: text('giver_id')
      .notNull()
      .references(() => participants.id, { onDelete: 'cascade' }),
    receiverId: text('receiver_id')
      .notNull()
      .references(() => participants.id, { onDelete: 'cascade' }),
    bidirectional: boolean('bidirectional').notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [index('exclusions_event_idx').on(t.eventId)],
)

export const assignments = pgTable(
  'assignments',
  {
    id: text('id').primaryKey(),
    eventId: text('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    giverId: text('giver_id')
      .notNull()
      .references(() => participants.id, { onDelete: 'cascade' }),
    receiverId: text('receiver_id')
      .notNull()
      .references(() => participants.id, { onDelete: 'cascade' }),
    revealedAt: ts('revealed_at'),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex('assignments_giver_uq').on(t.eventId, t.giverId), uniqueIndex('assignments_receiver_uq').on(t.eventId, t.receiverId)],
)

export const wishItems = pgTable(
  'wish_items',
  {
    id: text('id').primaryKey(),
    participantId: text('participant_id')
      .notNull()
      .references(() => participants.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    notes: text('notes').notNull().default(''),
    url: text('url'),
    price: real('price'),
    category: text('category').notNull().default('other'),
    priority: text('priority').notNull().default('medium'),
    createdAt: createdAt(),
  },
  (t) => [index('wish_items_participant_idx').on(t.participantId)],
)

/** Who is buying an item. Never shown to the wishlist's owner. */
export const reservations = pgTable('reservations', {
  wishItemId: text('wish_item_id')
    .primaryKey()
    .references(() => wishItems.id, { onDelete: 'cascade' }),
  reservedBy: text('reserved_by')
    .notNull()
    .references(() => participants.id, { onDelete: 'cascade' }),
  createdAt: createdAt(),
})

/** Anonymous notes between a Santa (giver) and their giftee. */
export const messages = pgTable(
  'messages',
  {
    id: text('id').primaryKey(),
    eventId: text('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    giverId: text('giver_id')
      .notNull()
      .references(() => participants.id, { onDelete: 'cascade' }),
    receiverId: text('receiver_id')
      .notNull()
      .references(() => participants.id, { onDelete: 'cascade' }),
    fromGiver: boolean('from_giver').notNull(),
    body: text('body').notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('messages_pair_idx').on(t.eventId, t.giverId, t.receiverId)],
)

export const eventsRelations = relations(events, ({ many }) => ({ participants: many(participants) }))
export const participantsRelations = relations(participants, ({ one }) => ({
  event: one(events, { fields: [participants.eventId], references: [events.id] }),
}))

export type EventRow = typeof events.$inferSelect
export type ParticipantRow = typeof participants.$inferSelect
export type WishItemRow = typeof wishItems.$inferSelect
