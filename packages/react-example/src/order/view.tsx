import type {FormEvent} from 'react'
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
import type {EditableOrderField} from '@clean-architecture-playground/core'
import reactLogo from '@/assets/react-logo.svg'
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
  <TextInput
    id={id}
    label={label}
    value={value}
    disabled
    styles={mono ? {input: {fontFamily: 'monospace', fontVariantNumeric: 'tabular-nums'}} : undefined}
  />
)

export const OrderView = ({viewModel, controller}: OrderViewProps) => {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void controller.save()
  }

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
              {viewModel.data && (
                <>
                  <Text size="sm" c="dimmed">/</Text>
                  <Text size="xs" fw={600} ff="monospace" c="cyan.7">#{viewModel.data.id}</Text>
                </>
              )}
            </Group>
            <Badge color="dark" variant="filled" radius="sm" ff="monospace">
              Clean Architecture
            </Badge>
          </Group>
        </Container>
      </Box>

      <Container size="md" py="xl">
        <form onSubmit={handleSubmit}>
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
              {viewModel.data ? (
                <>
                  <Title order={1} size="h2">Order #{viewModel.data.id}</Title>
                  <Text size="xs" c="dimmed" ff="monospace" mt={4}>
                    {viewModel.data.user} · {viewModel.data.sum}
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
                disabled={viewModel.backButton.disabled}
                leftSection={<ArrowLeft size={15} />}
                onClick={() => void controller.close()}
              >
                {viewModel.backButton.label}
              </Button>
              <Button id="save" type="submit" size="sm" color="dark" disabled={viewModel.saveButton.disabled}>
                {viewModel.saveButton.label}
              </Button>
            </Group>
          </Group>

          {viewModel.saving && <Progress value={100} animated size={3} color="cyan" mb="md" />}

          {viewModel.state === 'content' && viewModel.data ? (
            <Grid id="order-data" gap="lg">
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
                      {viewModel.data.sum}
                    </Badge>
                  </Group>

                  <Stack p="lg" gap="md">
                    <SimpleGrid cols={{base: 1, sm: 2}} spacing="md">
                      <Select
                        id="payment-status"
                        label="Payment Status"
                        data={['unpaid', 'paid']}
                        value={viewModel.data.paymentStatus}
                        disabled={viewModel.disabled}
                        allowDeselect={false}
                        error={viewModel.fieldErrors.paymentStatus?.message}
                        // allowDeselect={false}: the value is never null
                        onChange={(value) => controller.change('paymentStatus', value!)}
                      />

                      <Select
                        id="fulfillment-status"
                        label="Fulfillment Status"
                        data={['pending', 'fulfilled']}
                        value={viewModel.data.fulfillmentStatus}
                        disabled={viewModel.disabled}
                        allowDeselect={false}
                        error={viewModel.fieldErrors.fulfillmentStatus?.message}
                        // allowDeselect={false}: the value is never null
                        onChange={(value) => controller.change('fulfillmentStatus', value!)}
                      />
                    </SimpleGrid>

                    <TextInput
                      id="shipping-address"
                      name="shippingAddress"
                      label="Shipping Address"
                      value={viewModel.data.shippingAddress}
                      disabled={viewModel.disabled}
                      error={viewModel.fieldErrors.shippingAddress?.message}
                      onChange={(event) => controller.change('shippingAddress', event.currentTarget.value)}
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
                    <Text id="order-id" size="xs" fw={600} ff="monospace" c="cyan.7">
                      #{viewModel.data.id}
                    </Text>
                  </Group>

                  <Stack p="lg" gap="sm">
                    <InspectorField id="user-name" label="User Name" value={viewModel.data.user} />
                    <InspectorField id="sum" label="Sum" value={viewModel.data.sum} mono />
                    <InspectorField id="created-date" label="Created Date" value={viewModel.data.createdDate} mono />
                    <InspectorField id="updated-date" label="Updated Date" value={viewModel.data.updatedDate} mono />
                    <InspectorField id="billing-address" label="Billing Address" value={viewModel.data.billingAddress} />
                  </Stack>
                </Card>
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
}
