import type {KeyboardEvent, MouseEvent} from 'react'
import {Loader2, Trash2} from 'lucide-react'
import {Badge} from '@/components/ui/badge'
import {Button} from '@/components/ui/button'
import {TableCell, TableRow} from '@/components/ui/table'
import type {PresentedOrderListItem} from './presenter'

export interface OrderListController {
  initialize: () => Promise<void>
  refresh: () => Promise<void>
  loadMore: () => Promise<void>
  remove: (id: string) => Promise<void>
  open: (id: string) => Promise<void>
}

interface OrderListItemProps {
  itemData: PresentedOrderListItem
  controller: OrderListController
}

const StatusDotBadge = ({label, tone}: {label: string, tone: 'success' | 'pending'}) => (
  <Badge variant={tone === 'success' ? 'success' : 'warning'}>
    <span
      aria-hidden="true"
      className={tone === 'success' ? 'size-1.5 rounded-full bg-cyan-500' : 'size-1.5 rounded-full bg-amber-500'}
    />
    {label}
  </Badge>
)

export const OrderListItem = ({itemData, controller}: OrderListItemProps) => {
  const handleOpen = () => {
    if (!itemData.updating) void controller.open(itemData.id)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTableRowElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      handleOpen()
    }
  }

  const handleRemove = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    if (!itemData.updating) void controller.remove(itemData.id)
  }

  return (
    <TableRow
      tabIndex={0}
      aria-busy={itemData.updating || undefined}
      className={itemData.updating ? 'cursor-default opacity-60' : 'cursor-pointer hover:bg-cyan-50/40'}
      onClick={handleOpen}
      onKeyDown={handleKeyDown}
    >
      <TableCell>
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-7 shrink-0 items-center justify-center rounded-md bg-zinc-900 font-mono text-xs font-semibold text-white"
          >
            {itemData.userInitial || '?'}
          </span>
          <div className="flex items-center gap-2">
            <span className="font-medium text-foreground">{itemData.userName}</span>
            <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
              #{itemData.id}
            </span>
          </div>
        </div>
      </TableCell>
      <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">{itemData.createdDate}</TableCell>
      <TableCell className="font-mono text-sm font-semibold tabular-nums">{itemData.sum}</TableCell>
      <TableCell>
        <StatusDotBadge label={itemData.paymentStatus} tone={itemData.paymentTone} />
      </TableCell>
      <TableCell>
        <StatusDotBadge label={itemData.fulfillmentStatus} tone={itemData.fulfillmentTone} />
      </TableCell>
      <TableCell className="text-right">
        {itemData.updating ? (
          <Loader2
            role="progressbar"
            aria-label="Removing order"
            className="ml-auto size-4 animate-spin text-muted-foreground"
          />
        ) : (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Delete order"
            className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            onClick={handleRemove}
          >
            <Trash2 className="size-4" />
          </Button>
        )}
      </TableCell>
    </TableRow>
  )
}
