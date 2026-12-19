import {useEffect, useRef} from 'react'
import {Controller, useForm, type Resolver} from 'react-hook-form'
import {
  Alert,
  Badge,
  Box,
  Button,
  Card,
  Container,
  Grid,
  Group,
  Loader,
  Progress,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core'
import {useBlocker, useNavigate, useParams, useRouter} from '@tanstack/react-router'
import {AlertCircle, ArrowLeft} from 'lucide-react'
import * as z from 'zod/mini'
import reactLogo from '@/assets/react-logo.svg'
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
  <TextInput
    id={id}
    label={label}
    value={value}
    disabled
    styles={mono ? {input: {fontFamily: 'monospace', fontVariantNumeric: 'tabular-nums'}} : undefined}
  />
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
    <Box mih="100vh">
      <Box
        component="nav"
        pos="sticky"
        top={0}
        style={{
          zIndex: 20,
          borderBottom: '1px solid var(--mantine-color-gray-3)',
          background: 'rgba(255, 255, 255, 0.85)',
          backdropFilter: 'blur(10px)',
        }}
      >
        <Container size="md" h={56}>
          <Group h="100%" justify="space-between">
            <Group gap="xs">
              <img src={reactLogo} alt="React logo" width={20} height={20} />
              <Text size="sm" fw={600}>React Console</Text>
              <Text size="sm" c="dimmed">/</Text>
              <Text size="sm" c="dimmed">Orders</Text>
              {order && (
                <>
                  <Text size="sm" c="dimmed">/</Text>
                  <Text size="xs" fw={600} ff="monospace" c="cyan.7">#{order.id}</Text>
                </>
              )}
            </Group>
            <Badge color="dark" variant="filled" radius="sm" ff="monospace">
              Best Practices
            </Badge>
          </Group>
        </Container>
      </Box>

      <Container size="md" py="xl">
        <form onSubmit={onSubmit}>
          <Group
            component="header"
            justify="space-between"
            align="center"
            mb="lg"
            pb="md"
            wrap="wrap"
            gap="md"
            style={{borderBottom: '1px solid var(--mantine-color-gray-3)'}}
          >
            <Box>
              {order ? (
                <>
                  <Title order={1} size="h2">Order #{order.id}</Title>
                  <Text size="xs" c="dimmed" ff="monospace" mt={4}>
                    {order.user.name} · {formatCurrency(order.sum)}
                  </Text>
                </>
              ) : (
                <>
                  <Title order={1} size="h2">Order</Title>
                  <Text size="sm" c="dimmed" mt={4}>Order details</Text>
                </>
              )}
            </Box>

            <Group gap="xs">
              <Button
                variant="default"
                size="sm"
                disabled={orderQuery.isPending || saving}
                leftSection={<ArrowLeft size={15} />}
                onClick={goBack}
              >
                Back
              </Button>
              <Button type="submit" size="sm" color="dark" disabled={!canSave}>
                {saving ? 'Saving...' : 'Save'}
              </Button>
            </Group>
          </Group>

          {saving && <Progress value={100} animated size={3} color="cyan" mb="md" />}

          {order ? (
            <Grid gap="lg">
              <Grid.Col span={{base: 12, md: 8}}>
                <Card withBorder padding={0} radius="md">
                  <Group
                    justify="space-between"
                    px="lg"
                    py="sm"
                    bg="gray.0"
                    style={{borderBottom: '1px solid var(--mantine-color-gray-2)'}}
                  >
                    <Text size="xs" fw={600} tt="uppercase" ff="monospace" c="dimmed">
                      Editable Parameters
                    </Text>
                    <Badge color="dark" variant="filled" radius="sm" ff="monospace" className="tabular-nums">
                      {formatCurrency(order.sum)}
                    </Badge>
                  </Group>

                  <Stack p="lg" gap="md">
                    <SimpleGrid cols={{base: 1, sm: 2}} spacing="md">
                      <Controller
                        control={control}
                        name="paymentStatus"
                        render={({field}) => (
                          <Select
                            id="payment-status"
                            label="Payment Status"
                            data={[...paymentStatuses]}
                            value={field.value}
                            disabled={saving}
                            allowDeselect={false}
                            onChange={(value) => {
                              if (value) field.onChange(value)
                            }}
                          />
                        )}
                      />

                      <Controller
                        control={control}
                        name="fulfillmentStatus"
                        render={({field}) => (
                          <Select
                            id="fulfillment-status"
                            label="Fulfillment Status"
                            data={[...fulfillmentStatuses]}
                            value={field.value}
                            disabled={saving}
                            allowDeselect={false}
                            onChange={(value) => {
                              if (value) field.onChange(value)
                            }}
                          />
                        )}
                      />
                    </SimpleGrid>

                    <TextInput
                      id="shipping-address"
                      label="Shipping Address"
                      disabled={saving}
                      error={errors.shippingAddress?.message}
                      {...register('shippingAddress')}
                    />
                  </Stack>
                </Card>
              </Grid.Col>

              <Grid.Col span={{base: 12, md: 4}}>
                <Card withBorder padding={0} radius="md" bg="gray.0">
                  <Group
                    justify="space-between"
                    px="lg"
                    py="sm"
                    style={{borderBottom: '1px solid var(--mantine-color-gray-2)'}}
                  >
                    <Text size="xs" fw={600} tt="uppercase" ff="monospace" c="dimmed">
                      Order Inspector
                    </Text>
                    <Text size="xs" fw={600} ff="monospace" c="cyan.7">#{order.id}</Text>
                  </Group>

                  <Stack p="lg" gap="sm">
                    <InspectorField id="user-name" label="User Name" value={order.user.name} />
                    <InspectorField id="sum" label="Sum" value={formatCurrency(order.sum)} mono />
                    <InspectorField id="created-date" label="Created Date" value={formatDate(order.createdDate)} mono />
                    <InspectorField id="updated-date" label="Updated Date" value={formatDate(order.updatedDate)} mono />
                    <InspectorField id="billing-address" label="Billing Address" value={order.user.billingAddress} />
                  </Stack>
                </Card>
              </Grid.Col>
            </Grid>
          ) : loadError ? (
            <Card withBorder padding="lg" radius="md">
              <Alert color="red" variant="light" title="Order loading failed with error" icon={<AlertCircle size={18} />}>
                {loadError.message}{loadError.code ? ` (${loadError.code})` : ''}
              </Alert>
            </Card>
          ) : (
            <Card withBorder padding="xl" radius="md">
              <Stack align="center" justify="center" py="xl" gap="sm" role="status">
                <Loader color="cyan" aria-label="Loading order" />
                <Text size="xs" ff="monospace" c="dimmed">Loading order...</Text>
              </Stack>
            </Card>
          )}
        </form>
      </Container>
    </Box>
  )
}

export const OrderDetailPage = () => {
  const {id} = useParams({from: '/orders/$id'})
  return <OrderDetailScreen key={id} id={id} />
}
