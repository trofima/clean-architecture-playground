import type {ComponentProps} from 'react'
import * as AlertDialogPrimitive from '@radix-ui/react-alert-dialog'
import {cn} from '@/lib/utils'

export const AlertDialog = AlertDialogPrimitive.Root
export const AlertDialogPortal = AlertDialogPrimitive.Portal

export const AlertDialogOverlay = ({className, ...props}: ComponentProps<typeof AlertDialogPrimitive.Overlay>) => (
  <AlertDialogPrimitive.Overlay
    data-slot="alert-dialog-overlay"
    className={cn('fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px]', className)}
    {...props}
  />
)

export const AlertDialogContent = ({className, ...props}: ComponentProps<typeof AlertDialogPrimitive.Content>) => (
  <AlertDialogPortal>
    <AlertDialogOverlay />
    <AlertDialogPrimitive.Content
      data-slot="alert-dialog-content"
      className={cn(
        'fixed top-1/2 left-1/2 z-50 grid w-full max-w-md -translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl border bg-card p-6 shadow-lg',
        className,
      )}
      {...props}
    />
  </AlertDialogPortal>
)

export const AlertDialogHeader = ({className, ...props}: ComponentProps<'div'>) => (
  <div data-slot="alert-dialog-header" className={cn('flex flex-col gap-2 text-left', className)} {...props} />
)

export const AlertDialogFooter = ({className, ...props}: ComponentProps<'div'>) => (
  <div data-slot="alert-dialog-footer" className={cn('flex justify-end gap-2', className)} {...props} />
)

export const AlertDialogTitle = ({className, ...props}: ComponentProps<typeof AlertDialogPrimitive.Title>) => (
  <AlertDialogPrimitive.Title
    data-slot="alert-dialog-title"
    className={cn('text-lg font-semibold leading-snug', className)}
    {...props}
  />
)

export const AlertDialogDescription = ({
  className,
  ...props
}: ComponentProps<typeof AlertDialogPrimitive.Description>) => (
  <AlertDialogPrimitive.Description
    data-slot="alert-dialog-description"
    className={cn('text-sm text-muted-foreground', className)}
    {...props}
  />
)

export const AlertDialogAction = AlertDialogPrimitive.Action
export const AlertDialogCancel = AlertDialogPrimitive.Cancel
