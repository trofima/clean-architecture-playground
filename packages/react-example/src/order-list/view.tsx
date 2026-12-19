import {AlertCircle, ChevronDown, RefreshCw} from 'lucide-react'
import reactLogo from '@/assets/react-logo.svg'
import {Alert, AlertDescription, AlertTitle} from '@/components/ui/alert'
import {Badge} from '@/components/ui/badge'
import {Button} from '@/components/ui/button'
import {Card, CardFooter} from '@/components/ui/card'
import {Skeleton} from '@/components/ui/skeleton'
import {Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from '@/components/ui/table'
import {OrderListItem, type OrderListController} from './OrderListItem'
import type {OrderListViewModel} from './presenter'

const SKELETON_ROWS = [0, 1, 2, 3, 4]

interface OrderListViewProps {
  viewModel: OrderListViewModel
  controller: OrderListController
}

export const OrderListView = ({viewModel, controller}: OrderListViewProps) => (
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
          Clean Architecture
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

        <Button variant="default" size="sm" disabled={viewModel.loading} onClick={() => void controller.refresh()}>
          <RefreshCw className={viewModel.loading ? 'animate-spin' : undefined} />
          {viewModel.loading ? 'Refreshing...' : 'Refresh'}
        </Button>
      </header>

      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border bg-card px-4 py-3">
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Total Orders</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">{viewModel.total}</p>
        </div>
        <div className="rounded-lg border bg-card px-4 py-3">
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Loaded Rows</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">{viewModel.displayed}</p>
        </div>
        <div className="rounded-lg border bg-card px-4 py-3">
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Page Progress</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-cyan-700">
            {viewModel.currentPage}/{viewModel.totalPages}
          </p>
        </div>
      </div>

      <Card aria-label="Order list" role="region" className="overflow-hidden rounded-lg border-zinc-200/90 shadow-none">
        {viewModel.loading && (
          <div className="h-0.5 w-full overflow-hidden bg-cyan-100">
            <div className="h-full w-1/3 animate-pulse bg-cyan-500" />
          </div>
        )}

        {viewModel.error ? (
          <div className="p-6">
            <Alert variant="destructive">
              <AlertCircle />
              <div>
                <AlertTitle>Failed to load orders</AlertTitle>
                <AlertDescription>
                  {viewModel.error.message}{viewModel.error.code ? ` (${viewModel.error.code})` : ''}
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
              {viewModel.isFirstLoad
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
                : viewModel.list.map((order) => (
                  <OrderListItem key={order.id} itemData={order} controller={controller} />
                ))}
            </TableBody>
          </Table>
        )}

        <CardFooter className="bg-zinc-50/60 font-mono text-xs">
          <span className="tabular-nums">
            Page {viewModel.currentPage}/{viewModel.totalPages}
          </span>
          <div className="flex items-center gap-3">
            <span className="tabular-nums">
              {viewModel.displayed} of {viewModel.total}
            </span>
            {viewModel.canLoadMore && (
              <Button variant="outline" size="sm" onClick={() => void controller.loadMore()}>
                Load more
                <ChevronDown />
              </Button>
            )}
            {viewModel.isLoadingMore && (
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
