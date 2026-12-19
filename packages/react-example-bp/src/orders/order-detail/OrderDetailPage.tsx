import {useEffect, useRef} from 'react'
import {Controller, useForm, type Resolver} from 'react-hook-form'
import {useBlocker, useNavigate, useParams, useRouter} from '@tanstack/react-router'
import {AlertCircle, ArrowLeft, Loader2} from 'lucide-react'
import * as z from 'zod/mini'
import reactLogo from '@/assets/react-logo.svg'
import {Alert, AlertDescription, AlertTitle} from '@/components/ui/alert'
import {Badge} from '@/components/ui/badge'
import {Button} from '@/components/ui/button'
import {Card, CardContent, CardHeader, CardTitle} from '@/components/ui/card'
import {Input} from '@/components/ui/input'
import {Label} from '@/components/ui/label'
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from '@/components/ui/select'
import {useUiStore} from '@/shared/confirmation-store'
import {formatCurrency, formatDate} from '@/shared/formatters'
import {fulfillmentStatuses, paymentStatuses, type Order, type OrderChanges} from '../data-access/order'
import {orderChangesSchema} from '../data-access/order-schemas'
import {toApiError} from '../data-access/orders-api'
import {useOrderQuery, useSaveOrderMutation} from '../data-access/queries'

const orderChangesResolver: Resolver<OrderChanges> = async (values) => {
  const result = z.safeParse(orderChangesSchema, values)
  if (result.success) return {values: result.data, errors: {}}

  const errors: Record<string, {type: string, message: string}> = {}
  for (const issue of result.error.issues) {
    const field = String(issue.path[0] ?? 'root')
    if (!errors[field]) errors[field] = {type: issue.code, message: issue.message}
  }
  return {values: {}, errors}
}

const pickChanges = ({paymentStatus, fulfillmentStatus, shippingAddress}: Order): OrderChanges => ({
  paymentStatus,
  fulfillmentStatus,
  shippingAddress,
})

const areSame = (one: OrderChanges, other: OrderChanges) =>
  one.paymentStatus === other.paymentStatus &&
  one.fulfillmentStatus === other.fulfillmentStatus &&
  one.shippingAddress === other.shippingAddress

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

const OrderDetailScreen = ({id}: {id: string}) => {
  const router = useRouter()
  const navigate = useNavigate()
  const ask = useUiStore((state) => state.ask)
  const skipBlockerRef = useRef(false)

  const orderQuery = useOrderQuery(id)
  const saveMutation = useSaveOrderMutation()

  useEffect(() => {
    document.title = `Order #${id} — React Example BP`
  }, [id])

  const {
    control,
    register,
    handleSubmit,
    reset,
    watch,
    formState: {errors, isValid},
  } = useForm<OrderChanges>({
    resolver: orderChangesResolver,
    mode: 'onChange',
    defaultValues: {
      paymentStatus: 'unpaid',
      fulfillmentStatus: 'pending',
      shippingAddress: '',
    },
  })

  useEffect(() => {
    if (orderQuery.data) reset(pickChanges(orderQuery.data))
  }, [orderQuery.data, reset])

  const currentValues = watch()
  const hasUnsavedChanges = Boolean(orderQuery.data) && !areSame(pickChanges(orderQuery.data!), currentValues)
  const saving = saveMutation.isPending
  const canSave = hasUnsavedChanges && isValid && !saving

  useBlocker({
    shouldBlockFn: async () => {
      if (skipBlockerRef.current || !hasUnsavedChanges) return false
      const confirmed = await ask({
        title: 'Discard changes?',
        message: 'Changes will be lost. Are you sure you want to close this order?',
        confirmLabel: 'Discard',
        tone: 'warning',
      })
      if (confirmed) skipBlockerRef.current = true
      return !confirmed
    },
    enableBeforeUnload: false,
  })

  const goBack = () => {
    const state = router.state.location.state as {inApp?: boolean} | undefined
    if (state?.inApp) {
      router.history.back()
      return
    }
    void navigate({to: '/', replace: true})
  }

  const onSubmit = handleSubmit(async (changes) => {
    if (!orderQuery.data || !hasUnsavedChanges) return
    try {
      const saved = await saveMutation.mutateAsync({...orderQuery.data, ...changes})
      reset(pickChanges(saved))
      skipBlockerRef.current = true
      goBack()
    } catch {
      // Error notification is shown by useSaveOrderMutation's onError
    }
  })

  const order = orderQuery.data
  const loadError = orderQuery.isError ? toApiError(orderQuery.error) : undefined

  return (
    <div className="min-h-screen">
      <nav className="sticky top-0 z-20 border-b bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
          <div className="flex items-center gap-2.5 text-sm">
            <img src={reactLogo} alt="React logo" className="size-5 shrink-0" />
            <span className="font-semibold tracking-tight">React Console</span>
            <span className="text-zinc-300">/</span>
            <span className="text-muted-foreground">Orders</span>
            {order && (
              <>
                <span className="text-zinc-300">/</span>
                <span className="font-mono text-xs font-medium text-cyan-700">#{order.id}</span>
              </>
            )}
          </div>
          <Badge variant="default" className="font-mono text-[11px]">
            Best Practices
          </Badge>
        </div>
      </nav>

      <form className="mx-auto max-w-5xl px-6 py-8" onSubmit={onSubmit}>
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b pb-5">
          <div>
            {order ? (
              <>
                <h1 className="text-2xl font-semibold tracking-tight">Order #{order.id}</h1>
                <p className="mt-1 font-mono text-xs text-muted-foreground">
                  {order.user.name} · {formatCurrency(order.sum)}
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
            <Button variant="outline" size="sm" disabled={orderQuery.isPending || saving} onClick={goBack}>
              <ArrowLeft />
              Back
            </Button>
            <Button type="submit" size="sm" disabled={!canSave}>
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </div>
        </header>

        {saving && (
          <div className="mb-4 h-0.5 w-full overflow-hidden rounded-full bg-cyan-100">
            <div className="h-full w-1/3 animate-pulse bg-cyan-500" />
          </div>
        )}

        {order ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
            <Card className="overflow-hidden rounded-lg border-zinc-200/90 shadow-none">
              <CardHeader className="bg-zinc-50/70">
                <CardTitle className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                  Editable Parameters
                </CardTitle>
                <Badge variant="default" className="font-mono text-xs font-semibold tabular-nums">
                  {formatCurrency(order.sum)}
                </Badge>
              </CardHeader>

              <CardContent className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="payment-status" className="font-mono text-[11px]">Payment Status</Label>
                  <Controller
                    control={control}
                    name="paymentStatus"
                    render={({field}) => (
                      <Select value={field.value} disabled={saving} onValueChange={field.onChange}>
                        <SelectTrigger id="payment-status" aria-label="Payment Status">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {paymentStatuses.map((status) => (
                            <SelectItem key={status} value={status}>{status}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="fulfillment-status" className="font-mono text-[11px]">Fulfillment Status</Label>
                  <Controller
                    control={control}
                    name="fulfillmentStatus"
                    render={({field}) => (
                      <Select value={field.value} disabled={saving} onValueChange={field.onChange}>
                        <SelectTrigger id="fulfillment-status" aria-label="Fulfillment Status">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {fulfillmentStatuses.map((status) => (
                            <SelectItem key={status} value={status}>{status}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>

                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <Label htmlFor="shipping-address" className="font-mono text-[11px]">Shipping Address</Label>
                  <Input
                    id="shipping-address"
                    type="text"
                    disabled={saving}
                    aria-invalid={Boolean(errors.shippingAddress) || undefined}
                    {...register('shippingAddress')}
                  />
                  {errors.shippingAddress && (
                    <p className="text-xs font-medium text-destructive">{errors.shippingAddress.message}</p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="overflow-hidden rounded-lg border-zinc-200/90 bg-zinc-50/50 shadow-none">
              <CardHeader className="bg-zinc-50/80">
                <CardTitle className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                  Order Inspector
                </CardTitle>
                <span className="font-mono text-xs font-semibold text-cyan-700">#{order.id}</span>
              </CardHeader>

              <CardContent className="flex flex-col gap-4">
                <InspectorField id="user-name" label="User Name" value={order.user.name} />
                <InspectorField id="sum" label="Sum" value={formatCurrency(order.sum)} mono />
                <InspectorField id="created-date" label="Created Date" value={formatDate(order.createdDate)} mono />
                <InspectorField id="updated-date" label="Updated Date" value={formatDate(order.updatedDate)} mono />
                <InspectorField id="billing-address" label="Billing Address" value={order.user.billingAddress} />
              </CardContent>
            </Card>
          </div>
        ) : loadError ? (
          <Card className="rounded-lg border-zinc-200/90 shadow-none">
            <CardContent>
              <Alert variant="destructive">
                <AlertCircle />
                <div>
                  <AlertTitle>Order loading failed with error</AlertTitle>
                  <AlertDescription>
                    {loadError.message}{loadError.code ? ` (${loadError.code})` : ''}
                  </AlertDescription>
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

export const OrderDetailPage = () => {
  const {id} = useParams({from: '/orders/$id'})
  return <OrderDetailScreen key={id} id={id} />
}
