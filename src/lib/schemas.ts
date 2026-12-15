import { z } from 'zod'
import { CURRENCIES } from './labels'
import { cleanMultiline, cleanText, safeUrl } from './sanitize'
import { OCCASIONS, WISH_CATEGORIES, WISH_PRIORITIES } from './types'

const text = (max: number) => z.string().transform((v) => cleanText(v, max))
const multiline = (max: number) => z.string().transform((v) => cleanMultiline(v, max))

export const nameSchema = z
  .string()
  .transform((v) => cleanText(v, 60))
  .pipe(z.string().min(1, 'Enter a name').max(60, 'Keep names under 60 characters'))

export const optionalEmail = z
  .string()
  .nullish()
  .transform((v) => (v ?? '').trim().toLowerCase())
  .pipe(z.string().max(254))
  .refine((v) => v === '' || z.email().safeParse(v).success, 'Enter a valid email or leave it empty')
  .transform((v) => v || null)

const dateString = z
  .string()
  .nullish()
  .transform((v) => (v ?? '').trim())
  .refine((v) => v === '' || /^\d{4}-\d{2}-\d{2}$/.test(v), 'Pick a date')
  .transform((v) => v || null)

const money = z.coerce.number().int('Use a whole number').min(0, 'Can’t be negative').max(10_000_000)

export const eventDetailsSchema = z
  .object({
    name: text(80).pipe(z.string().min(2, 'Give your event a name').max(80)),
    description: multiline(600),
    occasion: z.enum(OCCASIONS),
    exchangeDate: dateString,
    location: text(120),
    currency: z.enum(CURRENCIES),
    budgetMin: money,
    budgetMax: money,
    instructions: multiline(1000),
  })
  .refine((v) => !v.budgetMax || v.budgetMin <= v.budgetMax, { message: 'Minimum is above the maximum', path: ['budgetMin'] })

export type EventDetailsInput = z.input<typeof eventDetailsSchema>
export type EventDetails = z.output<typeof eventDetailsSchema>

export const participantInputSchema = z.object({ name: nameSchema, email: optionalEmail })
export type ParticipantInput = z.output<typeof participantInputSchema>

export const createEventSchema = z.object({
  details: eventDetailsSchema,
  organizerJoins: z.boolean(),
  organizerName: nameSchema,
  participants: z.array(participantInputSchema).max(200, 'Up to 200 people per event'),
  allowSelfJoin: z.boolean(),
})
export type CreateEventInput = z.input<typeof createEventSchema>

export const wishItemSchema = z.object({
  title: text(120).pipe(z.string().min(1, 'What would you like?')),
  notes: multiline(500),
  url: z
    .string()
    .nullish()
    .transform((v) => (v ?? '').trim())
    .refine((v) => v === '' || safeUrl(v) !== null, 'Enter a web link starting with https://')
    .transform((v) => (v ? safeUrl(v) : null)),
  price: z
    .union([z.literal(''), z.null(), z.undefined(), z.coerce.number().min(0, 'Can’t be negative').max(10_000_000)])
    .transform((v) => (v === '' || v == null || Number.isNaN(v) ? null : v)),
  category: z.enum(WISH_CATEGORIES),
  priority: z.enum(WISH_PRIORITIES),
})
export type WishItemInput = z.input<typeof wishItemSchema>

export const messageSchema = multiline(800).pipe(z.string().min(1, 'Write a message first'))

export const signUpSchema = z.object({
  name: nameSchema,
  email: z.email('Enter a valid email'),
  password: z.string().min(8, 'Use at least 8 characters').max(128),
})
