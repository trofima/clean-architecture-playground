import type {ComponentProps} from 'react'
import * as LabelPrimitive from '@radix-ui/react-label'
import {cn} from '@/lib/utils'

export const Label = ({className, ...props}: ComponentProps<typeof LabelPrimitive.Root>) => (
  <LabelPrimitive.Root
    data-slot="label"
    className={cn(
      'text-xs font-semibold uppercase tracking-wider text-muted-foreground select-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
      className,
    )}
    {...props}
  />
)
