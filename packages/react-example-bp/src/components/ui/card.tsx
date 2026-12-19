import type {ComponentProps} from 'react'
import {cn} from '@/lib/utils'

export const Card = ({className, ...props}: ComponentProps<'div'>) => (
  <div
    data-slot="card"
    className={cn('rounded-xl border bg-card text-card-foreground shadow-xs', className)}
    {...props}
  />
)

export const CardHeader = ({className, ...props}: ComponentProps<'div'>) => (
  <div
    data-slot="card-header"
    className={cn('flex items-center justify-between gap-4 border-b px-6 py-4', className)}
    {...props}
  />
)

export const CardTitle = ({className, ...props}: ComponentProps<'h2'>) => (
  <h2
    data-slot="card-title"
    className={cn('text-base font-semibold leading-none tracking-tight', className)}
    {...props}
  />
)

export const CardContent = ({className, ...props}: ComponentProps<'div'>) => (
  <div data-slot="card-content" className={cn('p-6', className)} {...props} />
)

export const CardFooter = ({className, ...props}: ComponentProps<'footer'>) => (
  <footer
    data-slot="card-footer"
    className={cn('flex items-center justify-between gap-4 border-t px-6 py-3 text-sm text-muted-foreground', className)}
    {...props}
  />
)
