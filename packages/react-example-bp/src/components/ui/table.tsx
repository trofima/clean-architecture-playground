import type {ComponentProps} from 'react'
import {cn} from '@/lib/utils'

export const Table = ({className, ...props}: ComponentProps<'table'>) => (
  <div data-slot="table-container" className="relative w-full overflow-x-auto">
    <table data-slot="table" className={cn('w-full caption-bottom text-sm', className)} {...props} />
  </div>
)

export const TableHeader = ({className, ...props}: ComponentProps<'thead'>) => (
  <thead data-slot="table-header" className={cn('bg-muted/60 [&_tr]:border-b', className)} {...props} />
)

export const TableBody = ({className, ...props}: ComponentProps<'tbody'>) => (
  <tbody data-slot="table-body" className={cn('[&_tr:last-child]:border-0', className)} {...props} />
)

export const TableRow = ({className, ...props}: ComponentProps<'tr'>) => (
  <tr
    data-slot="table-row"
    className={cn('border-b transition-colors hover:bg-muted/50 focus-visible:bg-muted/60 focus-visible:outline-none', className)}
    {...props}
  />
)

export const TableHead = ({className, ...props}: ComponentProps<'th'>) => (
  <th
    data-slot="table-head"
    className={cn(
      'h-10 px-4 text-left align-middle text-xs font-semibold uppercase tracking-wider text-muted-foreground',
      className,
    )}
    {...props}
  />
)

export const TableCell = ({className, ...props}: ComponentProps<'td'>) => (
  <td data-slot="table-cell" className={cn('px-4 py-3 align-middle', className)} {...props} />
)
