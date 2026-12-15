/** Shared domain types used by the draw engine, server and UI. */
export type ID = string

export const OCCASIONS = ['christmas', 'office', 'family', 'friends', 'college', 'community', 'other'] as const
export type Occasion = (typeof OCCASIONS)[number]

export type EventPhase = 'open' | 'drawn' | 'completed'
export type EventStatus = 'open' | 'ready' | 'drawn' | 'completed' | 'archived'

/** `giverId` may not give to `receiverId`. When bidirectional, the reverse also applies. */
export interface Exclusion {
  id: ID
  giverId: ID
  receiverId: ID
  bidirectional: boolean
}

export interface Pairing {
  giverId: ID
  receiverId: ID
}

export const WISH_CATEGORIES = ['electronics', 'fashion', 'books', 'accessories', 'home', 'gaming', 'experiences', 'other'] as const
export type WishCategory = (typeof WISH_CATEGORIES)[number]

export const WISH_PRIORITIES = ['high', 'medium', 'low'] as const
export type WishPriority = (typeof WISH_PRIORITIES)[number]
