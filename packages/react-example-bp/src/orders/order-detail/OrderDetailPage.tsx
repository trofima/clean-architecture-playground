import {useEffect, useRef, type FormEvent} from 'react'
import {zodResolver} from '@hookform/resolvers/zod'
import {Controller, useForm} from 'react-hook-form'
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
import {useBlocker, useCanGoBack, useNavigate, useRouter} from '@tanstack/react-router'
import {AlertCircle, ArrowLeft} from 'lucide-react'
import {confirm} from '@/shared/confirmation-store'
import {formatCurrency, formatDate} from '@/shared/formatters'
import {fulfillmentStatuses, paymentStatuses, type Order, type OrderChanges} from '../data-access/order'
import {orderChangesSchema} from '../data-access/order-schemas'
import {describeFailure} from '../data-access/orders-api'
import {useOrderQuery, useSaveOrderMutation} from '../data-access/queries'

const pickChanges = ({paymentStatus, fulfillmentStatus, shippingAddress}: Order): OrderChanges => ({
  paymentStatus,
  fulfillmentStatus,
  shippingAddress,
})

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

export const OrderDetailPage = ({id}: {id: string}) => {
  const router = useRouter()
  const navigate = useNavigate()
  const canGoBack = useCanGoBack()
  // Set once leaving needs no confirmation: the changes were saved or discarded
  const skipBlockerRef = useRef(false)
  // Set once the page is left: an order saved after that has nothing to close
  const leftRef = useRef(false)
  useEffect(() => {
    leftRef.current = false
    return () => {
      leftRef.current = true
    }
  }, [])

  const orderQuery = useOrderQuery(id)
  const saveMutation = useSaveOrderMutation()
  const order = orderQuery.data

  const {
    control,
    register,
    handleSubmit,
    formState: {errors, isValid, isDirty},
  } = useForm<OrderChanges>({
    resolver: zodResolver(orderChangesSchema),
    mode: 'onChange',
    defaultValues: {
      paymentStatus: 'unpaid',
      fulfillmentStatus: 'pending',
      shippingAddress: '',
    },
    // The form edits the order as loaded
    values: order && pickChanges(order),
  })

  const hasUnsavedChanges = Boolean(order) && isDirty
  const saving = saveMutation.isPending
  const canSave = hasUnsavedChanges && isValid && !saving

  useBlocker({
    shouldBlockFn: async () => {
      if (skipBlockerRef.current || !hasUnsavedChanges) return false
      const confirmed = await confirm('Changes will be lost. Are you sure you want to close this order?', {type: 'warning'})
      if (confirmed) skipBlockerRef.current = true
      return !confirmed
    },
    enableBeforeUnload: false,
  })

  // Back where the order was opened from, or to the list when opened directly
  const goBack = () => {
    if (canGoBack) router.history.back()
    else void navigate({to: '/', replace: true})
  }

  const save = async (changes: OrderChanges) => {
    if (!order || !hasUnsavedChanges) return
    try {
      await saveMutation.mutateAsync({...order, ...changes})
    } catch {
      // Error notification is shown by useSaveOrderMutation's onError
      return
    }
    skipBlockerRef.current = true
    if (!leftRef.current) goBack()
  }

  const onSubmit = (event: FormEvent<HTMLFormElement>) => void handleSubmit(save)(event)

  const loadError = orderQuery.isError ? orderQuery.error : undefined

  return (
    <>
      <title>{`Order #${id} — React Example BP`}</title>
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
                {describeFailure(loadError)}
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
    </>
  )
}
