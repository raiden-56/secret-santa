'use client'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { CATEGORY_LABEL, PRIORITY_LABEL } from '@/lib/labels'
import { wishItemSchema, type WishItemInput } from '@/lib/schemas'
import type { z } from 'zod'

type WishItemOutput = z.output<typeof wishItemSchema>
import { WISH_CATEGORIES, WISH_PRIORITIES, type WishCategory, type WishPriority } from '@/lib/types'
import type { WishData } from './WishCard'

const EMPTY: WishItemInput = { title: '', notes: '', url: '', price: '', category: 'other', priority: 'medium' }

export function WishItemModal({ open, item, currency, saving, onClose, onSave }: { open: boolean; item: WishData | null; currency: string; saving: boolean; onClose: () => void; onSave: (v: WishItemOutput) => void }) {
  const { register, handleSubmit, formState } = useForm<WishItemInput, unknown, WishItemOutput>({
    resolver: zodResolver(wishItemSchema),
    values: open
      ? item
        ? { title: item.title, notes: item.notes, url: item.url ?? '', price: item.price == null ? '' : String(item.price), category: item.category as WishCategory, priority: item.priority as WishPriority }
        : EMPTY
      : undefined,
  })
  const e = formState.errors
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={item ? 'Edit gift idea' : 'Add a gift idea'}
      description="A link and a rough price help your Secret Santa a lot."
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={saving} onClick={handleSubmit((v) => onSave(v))}>
            {item ? 'Save' : 'Add to my wishlist'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit((v) => onSave(v))} className="grid gap-4 sm:grid-cols-2" noValidate>
        <Field label="Gift idea" error={e.title?.message} className="sm:col-span-2">
          <Input placeholder="e.g. Cosy wool socks" maxLength={120} {...register('title')} />
        </Field>
        <Field label="Category">
          <Select {...register('category')}>
            {WISH_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABEL[c]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="How much do you want it?">
          <Select {...register('priority')}>
            {WISH_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {PRIORITY_LABEL[p]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Link" optional error={e.url?.message}>
          <Input type="url" inputMode="url" placeholder="https://…" {...register('url')} />
        </Field>
        <Field label={`Rough price (${currency})`} optional error={e.price?.message as string | undefined}>
          <Input type="number" inputMode="decimal" min={0} {...register('price')} />
        </Field>
        <Field label="Notes" optional error={e.notes?.message} className="sm:col-span-2" hint="Size, colour, anything that helps.">
          <Textarea rows={3} maxLength={500} {...register('notes')} />
        </Field>
        <button type="submit" className="hidden" />
      </form>
    </Modal>
  )
}
