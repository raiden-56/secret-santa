'use client'
import { useSyncExternalStore } from 'react'

export interface ToastItem {
  id: number
  tone: 'success' | 'error' | 'info'
  title: string
  body?: string
}

let items: ToastItem[] = []
let nextId = 1
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

function push(tone: ToastItem['tone'], title: string, body?: string) {
  const id = nextId++
  items = [...items, { id, tone, title, body }].slice(-4)
  emit()
  setTimeout(() => dismiss(id), tone === 'error' ? 6000 : 3800)
}

export function dismiss(id: number) {
  items = items.filter((t) => t.id !== id)
  emit()
}

export const toast = {
  success: (title: string, body?: string) => push('success', title, body),
  error: (title: string, body?: string) => push('error', title, body),
  info: (title: string, body?: string) => push('info', title, body),
}

export function useToasts() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => items,
    () => items,
  )
}
