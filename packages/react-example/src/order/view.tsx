import {memo} from 'react'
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
import {AlertCircle, ArrowLeft} from 'lucide-react'
import type {OrderController} from './controller'
import reactLogo from '@/assets/react-logo.svg'
import type {OrderContentViewModel, OrderViewModel} from './presenter'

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

const OrderNav = memo(({orderId}: {orderId: string | undefined}) => (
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
          {orderId && (
            <>
              <Text size="sm" c="dimmed">/</Text>
              <Text size="xs" fw={600} ff="monospace" c="cyan.7">#{orderId}</Text>
            </>
          )}
        </Group>
        <Badge color="dark" variant="filled" radius="sm" ff="monospace">
          Clean Architecture
        </Badge>
      </Group>
    </Container>
  </Box>
))

const StatusFields = memo(({statuses, controller}: {
  statuses: OrderContentViewModel['statuses']
  controller: OrderController
}) => (
  <SimpleGrid cols={{base: 1, sm: 2}} spacing="md">
    <Select
      id="payment-status"
      label="Payment Status"
      data={['unpaid', 'paid']}
      value={statuses.paymentStatus}
      disabled={statuses.disabled}
      allowDeselect={false}
      error={statuses.paymentError}
      // allowDeselect={false}: the value is never null
      onChange={(value) => controller.change('paymentStatus', value)}
    />

    <Select
      id="fulfillment-status"
      label="Fulfillment Status"
      data={['pending', 'fulfilled']}
      value={statuses.fulfillmentStatus}
      disabled={statuses.disabled}
      allowDeselect={false}
      error={statuses.fulfillmentError}
      // allowDeselect={false}: the value is never null
      onChange={(value) => controller.change('fulfillmentStatus', value)}
    />
  </SimpleGrid>
))

const OrderInspector = memo(({inspector}: {inspector: OrderContentViewModel['inspector']}) => (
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
      <Text id="order-id" size="xs" fw={600} ff="monospace" c="cyan.7">
        #{inspector.id}
      </Text>
    </Group>

    <Stack p="lg" gap="sm">
      <InspectorField id="user-name" label="User Name" value={inspector.user} />
      <InspectorField id="sum" label="Sum" value={inspector.sum} mono />
      <InspectorField id="created-date" label="Created Date" value={inspector.createdDate} mono />
      <InspectorField id="updated-date" label="Updated Date" value={inspector.updatedDate} mono />
      <InspectorField id="billing-address" label="Billing Address" value={inspector.billingAddress} />
    </Stack>
  </Card>
))

const SaveButton = memo(({label, disabled}: OrderViewModel['saveButton']) => (
  <Button id="save" type="submit" size="sm" color="dark" disabled={disabled}>{label}</Button>
))

const ShippingAddress = memo(({address, controller}: {
  address: OrderContentViewModel['address']
  controller: OrderController
}) => (
  <TextInput
    id="shipping-address"
    name="shippingAddress"
    label="Shipping Address"
    value={address.value}
    disabled={address.disabled}
    error={address.error}
    onChange={(event) => controller.change('shippingAddress', event.currentTarget.value)}
  />
))

interface OrderHeaderProps extends Pick<OrderViewModel, 'backButton' | 'saveButton'> {
  heading: OrderContentViewModel['heading'] | undefined
  controller: OrderController
}

const OrderHeader = memo(({heading, backButton, saveButton, controller}: OrderHeaderProps) => (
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
      {heading ? (
        <>
          <Title order={1} size="h2">Order #{heading.id}</Title>
          <Text size="xs" c="dimmed" ff="monospace" mt={4}>
            {heading.user} · {heading.sum}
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
        id="back"
        variant="default"
        size="sm"
        disabled={backButton.disabled}
        leftSection={<ArrowLeft size={15} />}
        onClick={() => void controller.close()}
      >
        {backButton.label}
      </Button>
      <SaveButton {...saveButton} />
    </Group>
  </Group>
))

const EditableHeader = memo(({sum}: {sum: string}) => (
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
      {sum}
    </Badge>
  </Group>
))

interface OrderViewProps {
  viewModel: OrderViewModel
  controller: OrderController
}

export const OrderView = ({viewModel, controller}: OrderViewProps) => (
  <Box mih="100vh">
    <OrderNav orderId={viewModel.content?.heading.id} />

    <Container size="md" py="xl">
      <form onSubmit={controller.save}>
        <OrderHeader
          heading={viewModel.content?.heading}
          backButton={viewModel.backButton}
          saveButton={viewModel.saveButton}
          controller={controller}
        />

        {viewModel.saving && <Progress value={100} animated size={3} color="cyan" mb="md" />}

        {viewModel.state === 'content' && viewModel.content ? (
          <Grid id="order-data" gap="lg">
            <Grid.Col span={{base: 12, md: 8}}>
              <Card withBorder padding={0} radius="md">
                <EditableHeader sum={viewModel.content.heading.sum} />

                <Stack p="lg" gap="md">
                  <StatusFields statuses={viewModel.content.statuses} controller={controller} />
                  <ShippingAddress address={viewModel.content.address} controller={controller} />
                </Stack>
              </Card>
            </Grid.Col>

            <Grid.Col span={{base: 12, md: 4}}>
              <OrderInspector inspector={viewModel.content.inspector} />
            </Grid.Col>
          </Grid>
        ) : viewModel.state === 'error' && viewModel.error ? (
          <Card withBorder padding="lg" radius="md">
            <Alert color="red" variant="light" title={viewModel.error.title} icon={<AlertCircle size={18} />}>
              {viewModel.error.description}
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
