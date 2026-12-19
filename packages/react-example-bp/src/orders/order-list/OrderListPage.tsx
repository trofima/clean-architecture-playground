import {useEffect, type KeyboardEvent, type MouseEvent} from 'react'
import {useNavigate} from '@tanstack/react-router'
import {AlertCircle, ChevronDown, Loader2, RefreshCw, Trash2} from 'lucide-react'
import reactLogo from '@/assets/react-logo.svg'
import {Alert, AlertDescription, AlertTitle} from '@/components/ui/alert'
import {Badge} from '@/components/ui/badge'
import {Button} from '@/components/ui/button'
import {Card, CardFooter} from '@/components/ui/card'
import {Skeleton} from '@/components/ui/skeleton'
import {Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from '@/components/ui/table'
import {useUiStore} from '@/shared/confirmation-store'
import {formatCurrency, formatDate} from '@/shared/formatters'
import {notifyError} from '@/shared/notifications'
import type {OrderSummary} from '../data-access/order'
import {toApiError} from '../data-access/orders-api'
import {PAGE_SIZE, useOrdersListQuery, useRemoveOrderMutation} from '../data-access/queries'
import {StatusBadge} from '../ui/StatusBadge'

const SKELETON_ROWS = [0, 1, 2, 3, 4]

export const OrderListPage = () => {
  const navigate = useNavigate()
  const ask = useUiStore((state) => state.ask)
  const removingIds = useUiStore((state) => state.removingIds)

  const query = useOrdersListQuery()
  const removeOrder = useRemoveOrderMutation()

  useEffect(() => {
    document.title = 'Orders — React Example BP'
  }, [])

  const orders = query.data?.pages.flatMap((page) => page.list) ?? []
  const total = query.data?.pages.at(-1)?.total ?? 0
  const isFirstLoad = query.isPending && orders.length === 0
  const isLoading = query.isFetching
  const isLoadingMore = query.isFetchingNextPage
  const canLoadMore = Boolean(query.hasNextPage) && !isLoading && !query.isError
  const currentPage = orders.length ? Math.ceil(orders.length / PAGE_SIZE) : 0
  const totalPages = total ? Math.ceil(total / PAGE_SIZE) : 0
  const loadError = query.isError && orders.length === 0 ? toApiError(query.error) : undefined

  const handleRefresh = async () => {
    const result = await query.refetch()
    if (result.isError && orders.length > 0) notifyError(toApiError(result.error).message)
  }

  const handleLoadMore = async () => {
    const result = await query.fetchNextPage()
    if (result.isError && orders.length > 0) notifyError(toApiError(result.error).message)
  }

  const openOrder = (order: OrderSummary) => {
    if (removingIds.includes(order.id)) return
    void navigate({
      to: '/orders/$id',
      params: {id: order.id},
      state: {inApp: true} as never,
    })
  }

  const handleRowKeyDown = (order: OrderSummary, event: KeyboardEvent<HTMLTableRowElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      openOrder(order)
    }
  }

  const handleRemove = async (order: OrderSummary, event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    if (removingIds.includes(order.id)) return
    const confirmed = await ask({
      title: 'Remove order?',
      message: `Are you sure you want to remove order #${order.id}?`,
      confirmLabel: 'Remove',
      tone: 'danger',
    })
    if (!confirmed) return
    removeOrder.mutate(order.id)
  }

  return (
    <div className="min-h-screen">
      <nav className="sticky top-0 z-20 border-b bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2.5 text-sm">
            <img src={reactLogo} alt="React logo" className="size-5 shrink-0" />
            <span className="font-semibold tracking-tight">React Console</span>
            <span className="text-zinc-300">/</span>
            <span className="text-muted-foreground">Orders</span>
          </div>
          <Badge variant="default" className="font-mono text-[11px]">
            Best Practices
          </Badge>
        </div>
      </nav>

      <main className="mx-auto max-w-6xl px-6 py-8">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Orders</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage orders and their payment and fulfillment status
            </p>
          </div>

          <Button variant="default" size="sm" disabled={isLoading} onClick={() => void handleRefresh()}>
            <RefreshCw className={isLoading ? 'animate-spin' : undefined} />
            {isLoading ? 'Refreshing...' : 'Refresh'}
          </Button>
        </header>

        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-lg border bg-card px-4 py-3">
            <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Total Orders</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">{total}</p>
          </div>
          <div className="rounded-lg border bg-card px-4 py-3">
            <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Loaded Rows</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">{orders.length}</p>
          </div>
          <div className="rounded-lg border bg-card px-4 py-3">
            <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Page Progress</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-cyan-700">
              {currentPage}/{totalPages}
            </p>
          </div>
        </div>

        <Card role="region" aria-label="Order list" className="overflow-hidden rounded-lg border-zinc-200/90 shadow-none">
          {isLoading && (
            <div className="h-0.5 w-full overflow-hidden bg-cyan-100">
              <div className="h-full w-1/3 animate-pulse bg-cyan-500" />
            </div>
          )}

          {loadError ? (
            <div className="p-6">
              <Alert variant="destructive">
                <AlertCircle />
                <div>
                  <AlertTitle>Failed to load orders</AlertTitle>
                  <AlertDescription>
                    {loadError.message}{loadError.code ? ` (${loadError.code})` : ''}
                  </AlertDescription>
                </div>
              </Alert>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-zinc-50/80 hover:bg-zinc-50/80">
                  <TableHead className="font-mono text-[11px]">User</TableHead>
                  <TableHead className="font-mono text-[11px]">Created</TableHead>
                  <TableHead className="font-mono text-[11px]">Sum</TableHead>
                  <TableHead className="font-mono text-[11px]">Payment</TableHead>
                  <TableHead className="font-mono text-[11px]">Fulfillment</TableHead>
                  <TableHead className="w-14 text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isFirstLoad
                  ? SKELETON_ROWS.map((index) => (
                    <TableRow key={index} aria-hidden="true" className="hover:bg-transparent">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Skeleton className="size-7 rounded-md" />
                          <Skeleton className="h-4 w-36" />
                        </div>
                      </TableCell>
                      <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-16 rounded-md" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-20 rounded-md" /></TableCell>
                      <TableCell />
                    </TableRow>
                  ))
                  : orders.map((order) => {
                    const isRemoving = removingIds.includes(order.id)
                    const initial = order.userName?.charAt(0).toUpperCase() ?? '?'
                    return (
                      <TableRow
                        key={order.id}
                        tabIndex={0}
                        aria-busy={isRemoving || undefined}
                        className={isRemoving ? 'cursor-default opacity-60' : 'cursor-pointer hover:bg-cyan-50/40'}
                        onClick={() => openOrder(order)}
                        onKeyDown={(event) => handleRowKeyDown(order, event)}
                      >
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <span
                              aria-hidden="true"
                              className="flex size-7 shrink-0 items-center justify-center rounded-md bg-zinc-900 font-mono text-xs font-semibold text-white"
                            >
                              {initial}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-foreground">{order.userName ?? ''}</span>
                              <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                                #{order.id}
                              </span>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">
                          {formatDate(order.createdDate)}
                        </TableCell>
                        <TableCell className="font-mono text-sm font-semibold tabular-nums">
                          {formatCurrency(order.sum)}
                        </TableCell>
                        <TableCell><StatusBadge status={order.paymentStatus} /></TableCell>
                        <TableCell><StatusBadge status={order.fulfillmentStatus} /></TableCell>
                        <TableCell className="text-right">
                          {isRemoving ? (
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
                              onClick={(event) => void handleRemove(order, event)}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
              </TableBody>
            </Table>
          )}

          <CardFooter className="bg-zinc-50/60 font-mono text-xs">
            <span className="tabular-nums">Page {currentPage}/{totalPages}</span>
            <div className="flex items-center gap-3">
              <span className="tabular-nums">{orders.length} of {total}</span>
              {canLoadMore && (
                <Button variant="outline" size="sm" onClick={() => void handleLoadMore()}>
                  Load more
                  <ChevronDown />
                </Button>
              )}
              {isLoadingMore && (
                <span role="status" className="text-xs font-medium text-muted-foreground">
                  Loading more...
                </span>
              )}
            </div>
          </CardFooter>
        </Card>
      </main>
    </div>
  )
}
