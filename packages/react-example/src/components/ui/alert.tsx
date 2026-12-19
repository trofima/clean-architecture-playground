import type {ComponentProps} from 'react'
import {cva, type VariantProps} from 'class-variance-authority'
import {cn} from '@/lib/utils'

const alertVariants = cva(
  'relative flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-sm [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-card text-foreground',
        destructive: 'border-destructive/40 bg-destructive/5 text-destructive [&>svg]:text-destructive',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

export const Alert = ({className, variant, ...props}: ComponentProps<'div'> & VariantProps<typeof alertVariants>) => (
  <div role="alert" data-slot="alert" className={cn(alertVariants({variant}), className)} {...props} />
)

export const AlertTitle = ({className, ...props}: ComponentProps<'h5'>) => (
  <h5 data-slot="alert-title" className={cn('font-semibold leading-none tracking-tight', className)} {...props} />
)

export const AlertDescription = ({className, ...props}: ComponentProps<'div'>) => (
  <div data-slot="alert-description" className={cn('mt-1 text-sm opacity-90', className)} {...props} />
)
