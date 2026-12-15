import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import Link from 'next/link'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/cn'

export type ButtonVariant = 'primary' | 'festive' | 'secondary' | 'ghost' | 'gold' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

const base =
  'inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap select-none transition-[background-color,border-color,color,box-shadow,transform] duration-200 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-pine-700 text-ivory hover:bg-pine-600 shadow-[0_6px_16px_-8px_rgba(22,75,56,0.7)] dark:bg-pine-500 dark:hover:bg-pine-400',
  festive: 'bg-cranberry-600 text-ivory hover:bg-cranberry-500 shadow-[0_6px_16px_-8px_rgba(168,50,69,0.75)]',
  secondary: 'bg-surface text-ink border border-line hover:border-pine-300 hover:bg-surface-2',
  ghost: 'text-ink hover:bg-surface-2',
  gold: 'bg-gold-400 text-pine-900 hover:bg-gold-300 shadow-[0_6px_16px_-8px_rgba(196,155,74,0.8)]',
  danger: 'bg-surface text-cranberry-600 border border-cranberry-200 hover:bg-cranberry-50 dark:text-cranberry-200 dark:border-cranberry-700 dark:hover:bg-cranberry-700/20',
}

const sizes: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-sm rounded-xl',
  md: 'h-11 px-5 text-[15px] rounded-xl',
  lg: 'h-13 px-7 text-base rounded-2xl',
}

export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', className?: string) {
  return cn(base, variants[variant], sizes[size], className)
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  icon?: ReactNode
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading, icon, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button ref={ref} type={type} className={buttonClass(variant, size, className)} disabled={disabled || loading} {...rest}>
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  )
})

interface ButtonLinkProps extends Omit<React.ComponentProps<typeof Link>, 'className'> {
  className?: string
  variant?: ButtonVariant
  size?: ButtonSize
  icon?: ReactNode
}

export function ButtonLink({ variant = 'primary', size = 'md', icon, className, children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={buttonClass(variant, size, className)} {...rest}>
      {icon}
      {children}
    </Link>
  )
}

export function IconButton({ label, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn('inline-flex size-10 items-center justify-center rounded-xl text-ink/80 hover:bg-surface-2 hover:text-ink transition-colors', className)}
      {...rest}
    >
      {children}
    </button>
  )
}
