import type {ComponentProps} from 'react'
import {cva, type VariantProps} from 'class-variance-authority'
import {cn} from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium capitalize transition-colors',
  {
    variants: {
      variant: {
        default: 'border-cyan-200 bg-cyan-50 text-cyan-800',
        secondary: 'border-border bg-secondary text-secondary-foreground',
        outline: 'border-border bg-card text-foreground',
        success: 'border-zinc-200 bg-white text-zinc-900',
        warning: 'border-zinc-200 bg-zinc-50 text-zinc-700',
        destructive: 'border-destructive/30 bg-destructive/10 text-destructive',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

export type BadgeProps = ComponentProps<'span'> & VariantProps<typeof badgeVariants>

export const Badge = ({className, variant, ...props}: BadgeProps) => (
  <span data-slot="badge" className={cn(badgeVariants({variant}), className)} {...props} />
)
