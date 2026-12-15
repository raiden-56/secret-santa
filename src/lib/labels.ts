import type { EventStatus, Occasion, WishCategory, WishPriority } from './types'

export const OCCASION_LABEL: Record<Occasion, string> = {
  christmas: 'Christmas',
  office: 'Office party',
  family: 'Family',
  friends: 'Friends',
  college: 'College',
  community: 'Community',
  other: 'Something else',
}

export const STATUS_LABEL: Record<EventStatus, string> = {
  open: 'Collecting people',
  ready: 'Ready to draw',
  drawn: 'Names drawn',
  completed: 'Completed',
  archived: 'Archived',
}

export const CATEGORY_LABEL: Record<WishCategory, string> = {
  electronics: 'Electronics',
  fashion: 'Fashion',
  books: 'Books',
  accessories: 'Accessories',
  home: 'Home & lifestyle',
  gaming: 'Gaming',
  experiences: 'Experiences',
  other: 'Other',
}

export const PRIORITY_LABEL: Record<WishPriority, string> = {
  high: 'Would love this',
  medium: 'Nice to have',
  low: 'Just an idea',
}

export const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'AUD', 'CAD', 'SGD', 'AED', 'JPY', 'CHF', 'SEK', 'NZD', 'ZAR'] as const
