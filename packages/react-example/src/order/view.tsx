import type {FormEvent} from 'react'
import {AlertCircle, ArrowLeft, Loader2} from 'lucide-react'
import type {EditableOrderField} from '@clean-architecture-playground/core'
import reactLogo from '@/assets/react-logo.svg'
import {Alert, AlertDescription, AlertTitle} from '@/components/ui/alert'
import {Badge} from '@/components/ui/badge'
import {Button} from '@/components/ui/button'
import {Card, CardContent, CardHeader, CardTitle} from '@/components/ui/card'
import {Input} from '@/components/ui/input'
import {Label} from '@/components/ui/label'
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from '@/components/ui/select'
import type {OrderViewModel} from './presenter'

export interface OrderController {
  initialize: () => Promise<void>
  change: (field: EditableOrderField, value: string) => void
  close: () => Promise<void>
  confirmClose: () => Promise<boolean>
  save: () => Promise<void>
}

interface OrderViewProps {
  viewModel: OrderViewModel
  controller: OrderController
}

const InspectorField = ({id, label, value, mono = false}: {
  id: string
  label: string
  value: string
  mono?: boolean
}) => (
  <div className="flex flex-col gap-1.5">
    <Label htmlFor={id} className="font-mono text-[11px]">{label}</Label>
    <Input id={id} value={value} className={mono ? 'font-mono text-xs tabular-nums' : 'text-sm'} disabled />
  </div>
)

export const OrderView = ({viewModel, controller}: OrderViewProps) => {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void controller.save()
  }

  return (
    <div className="min-h-screen">
      <nav className="sticky top-0 z-20 border-b bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
          <div className="flex items-center gap-2.5 text-sm">
            <img src={reactLogo} alt="React logo" className="size-5 shrink-0" />
            <span className="font-semibold tracking-tight">React Console</span>
            <span className="text-zinc-300">/</span>
            <span className="text-muted-foreground">Orders</span>
            {viewModel.data && (
              <>
                <span className="text-zinc-300">/</span>
                <span className="font-mono text-xs font-medium text-cyan-700">#{viewModel.data.id}</span>
              </>
            )}
          </div>
          <Badge variant="default" className="font-mono text-[11px]">
            Clean Architecture
          </Badge>
        </div>
      </nav>

      <form className="mx-auto max-w-5xl px-6 py-8" onSubmit={handleSubmit}>
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b pb-5">
          <div>
            {viewModel.data ? (
              <>
                <h1 className="text-2xl font-semibold tracking-tight">Order #{viewModel.data.id}</h1>
                <p className="mt-1 font-mono text-xs text-muted-foreground">
                  {viewModel.data.user} · {viewModel.data.sum}
                </p>
              </>
            ) : (
              <>
                <h1 className="text-2xl font-semibold tracking-tight">Order</h1>
                <p className="mt-1 text-sm text-muted-foreground">Order details</p>
              </>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              id="back"
              variant="outline"
              size="sm"
              disabled={viewModel.backButton.disabled}
              onClick={() => void controller.close()}
            >
              <ArrowLeft />
              {viewModel.backButton.label}
            </Button>
            <Button id="save" type="submit" size="sm" disabled={viewModel.saveButton.disabled}>
              {viewModel.saveButton.label}
            </Button>
          </div>
        </header>

        {viewModel.saving && (
          <div className="mb-4 h-0.5 w-full overflow-hidden rounded-full bg-cyan-100">
            <div className="h-full w-1/3 animate-pulse bg-cyan-500" />
          </div>
        )}

        {viewModel.state === 'content' && viewModel.data ? (
          <div id="order-data" className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
            <Card className="overflow-hidden rounded-lg border-zinc-200/90 shadow-none">
              <CardHeader className="bg-zinc-50/70">
                <CardTitle className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                  Editable Parameters
                </CardTitle>
                <Badge variant="default" className="font-mono text-xs font-semibold tabular-nums">
                  {viewModel.data.sum}
                </Badge>
              </CardHeader>

              <CardContent className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="payment-status" className="font-mono text-[11px]">Payment Status</Label>
                  <Select
                    value={viewModel.data.paymentStatus}
                    disabled={viewModel.disabled}
                    onValueChange={(value) => controller.change('paymentStatus', value)}
                  >
                    <SelectTrigger
                      id="payment-status"
                      aria-label="Payment Status"
                      aria-invalid={Boolean(viewModel.fieldErrors.paymentStatus) || undefined}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unpaid">unpaid</SelectItem>
                      <SelectItem value="paid">paid</SelectItem>
                    </SelectContent>
                  </Select>
                  {viewModel.fieldErrors.paymentStatus && (
                    <p className="text-xs font-medium text-destructive">
                      {viewModel.fieldErrors.paymentStatus.message}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="fulfillment-status" className="font-mono text-[11px]">Fulfillment Status</Label>
                  <Select
                    value={viewModel.data.fulfillmentStatus}
                    disabled={viewModel.disabled}
                    onValueChange={(value) => controller.change('fulfillmentStatus', value)}
                  >
                    <SelectTrigger
                      id="fulfillment-status"
                      aria-label="Fulfillment Status"
                      aria-invalid={Boolean(viewModel.fieldErrors.fulfillmentStatus) || undefined}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">pending</SelectItem>
                      <SelectItem value="fulfilled">fulfilled</SelectItem>
                    </SelectContent>
                  </Select>
                  {viewModel.fieldErrors.fulfillmentStatus && (
                    <p className="text-xs font-medium text-destructive">
                      {viewModel.fieldErrors.fulfillmentStatus.message}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <Label htmlFor="shipping-address" className="font-mono text-[11px]">Shipping Address</Label>
                  <Input
                    id="shipping-address"
                    name="shippingAddress"
                    type="text"
                    value={viewModel.data.shippingAddress}
                    disabled={viewModel.disabled}
                    aria-invalid={Boolean(viewModel.fieldErrors.shippingAddress) || undefined}
                    onChange={(event) => controller.change('shippingAddress', event.currentTarget.value)}
                  />
                  {viewModel.fieldErrors.shippingAddress && (
                    <p className="text-xs font-medium text-destructive">
                      {viewModel.fieldErrors.shippingAddress.message}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="overflow-hidden rounded-lg border-zinc-200/90 bg-zinc-50/50 shadow-none">
              <CardHeader className="bg-zinc-50/80">
                <CardTitle className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                  Order Inspector
                </CardTitle>
                <span id="order-id" className="font-mono text-xs font-semibold text-cyan-700">
                  #{viewModel.data.id}
                </span>
              </CardHeader>

              <CardContent className="flex flex-col gap-4">
                <InspectorField id="user-name" label="User Name" value={viewModel.data.user} />
                <InspectorField id="sum" label="Sum" value={viewModel.data.sum} mono />
                <InspectorField id="created-date" label="Created Date" value={viewModel.data.createdDate} mono />
                <InspectorField id="updated-date" label="Updated Date" value={viewModel.data.updatedDate} mono />
                <InspectorField id="billing-address" label="Billing Address" value={viewModel.data.billingAddress} />
              </CardContent>
            </Card>
          </div>
        ) : viewModel.state === 'error' && viewModel.error ? (
          <Card className="rounded-lg border-zinc-200/90 shadow-none">
            <CardContent>
              <Alert variant="destructive">
                <AlertCircle />
                <div>
                  <AlertTitle>{viewModel.error.title}</AlertTitle>
                  <AlertDescription>{viewModel.error.description}</AlertDescription>
                </div>
              </Alert>
            </CardContent>
          </Card>
        ) : (
          <Card className="rounded-lg border-zinc-200/90 shadow-none">
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground" role="status">
              <Loader2 className="size-7 animate-spin text-cyan-600" aria-label="Loading order" />
              <p className="font-mono text-xs">Loading order...</p>
            </div>
          </Card>
        )}
      </form>
    </div>
  )
}
