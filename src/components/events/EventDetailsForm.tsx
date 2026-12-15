'use client'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Briefcase, GraduationCap, HeartHandshake, Home, Sparkles, TreePine, Users, type LucideIcon } from 'lucide-react'
import { OCCASIONS, type Occasion } from '@/lib/types'
import { eventDetailsSchema, type EventDetails, type EventDetailsInput } from '@/lib/schemas'
import { CURRENCIES, OCCASION_LABEL } from '@/lib/labels'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { cn } from '@/lib/cn'

export const OCCASION_ICON: Record<Occasion, LucideIcon> = {
  christmas: TreePine,
  office: Briefcase,
  family: Home,
  friends: Users,
  college: GraduationCap,
  community: HeartHandshake,
  other: Sparkles,
}

interface Props {
  formId: string
  defaultValues: EventDetailsInput
  onSubmit: (details: EventDetails) => void
}

export function EventDetailsForm({ formId, defaultValues, onSubmit }: Props) {
  const { register, handleSubmit, control, formState } = useForm<EventDetailsInput, unknown, EventDetails>({
    resolver: zodResolver(eventDetailsSchema),
    defaultValues,
    mode: 'onTouched',
  })
  const e = formState.errors

  return (
    <form id={formId} onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-7">
      <Field label="Event name" error={e.name?.message}>
        <Input placeholder="e.g. Family Christmas 2026" {...register('name')} />
      </Field>

      <fieldset>
        <legend className="text-sm font-semibold">Occasion</legend>
        <Controller
          control={control}
          name="occasion"
          render={({ field }) => (
            <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Occasion">
              {OCCASIONS.map((o) => {
                const Icon = OCCASION_ICON[o]
                const active = field.value === o
                return (
                  <button
                    key={o}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => field.onChange(o)}
                    className={cn(
                      'flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-3 text-xs font-semibold transition-all',
                      active ? 'border-pine-600 bg-pine-50 text-pine-800 shadow-card dark:bg-pine-700/30 dark:text-pine-100' : 'border-line bg-surface text-muted hover:border-pine-300 hover:text-ink',
                    )}
                  >
                    <Icon className="size-5" aria-hidden />
                    {OCCASION_LABEL[o]}
                  </button>
                )
              })}
            </div>
          )}
        />
      </fieldset>

      <Field label="Description" optional error={e.description?.message} hint="A friendly line for your invitations.">
        <Textarea placeholder="Our yearly gift swap — keep it thoughtful and keep it secret!" {...register('description')} />
      </Field>

      <Field label="Gift exchange date" optional error={e.exchangeDate?.message} hint="When gifts are handed over. Shows a countdown for everyone.">
        <Input type="date" {...register('exchangeDate')} />
      </Field>

      <Field label="Location or venue" optional error={e.location?.message}>
        <Input placeholder="e.g. Grandma’s house, or Zoom" {...register('location')} />
      </Field>

      <div className="grid gap-5 sm:grid-cols-[140px_1fr_1fr]">
        <Field label="Currency" error={e.currency?.message}>
          <Select {...register('currency')}>
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Minimum budget" error={e.budgetMin?.message}>
          <Input type="number" inputMode="numeric" min={0} step={1} {...register('budgetMin', { valueAsNumber: true })} />
        </Field>
        <Field label="Maximum budget" error={e.budgetMax?.message}>
          <Input type="number" inputMode="numeric" min={0} step={1} {...register('budgetMax', { valueAsNumber: true })} />
        </Field>
      </div>

      <Field label="Instructions for participants" optional error={e.instructions?.message}>
        <Textarea rows={3} placeholder="e.g. Wrap your gift and add a name tag. Handmade gifts welcome!" {...register('instructions')} />
      </Field>
    </form>
  )
}
