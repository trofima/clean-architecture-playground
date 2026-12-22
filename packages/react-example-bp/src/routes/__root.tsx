import {Badge, Box, Container, Group, Text} from '@mantine/core'
import {Outlet, createRootRoute, useMatch} from '@tanstack/react-router'
import reactLogo from '@/assets/react-logo.svg'
import {useOrderQuery} from '@/orders/data-access/queries'

// The order shown, once it is loaded
const OrderCrumb = ({id}: {id: string}) => {
  const {data: order} = useOrderQuery(id)
  if (!order) return null
  return (
    <>
      <Text size="sm" c="dimmed">/</Text>
      <Text size="xs" fw={600} ff="monospace" c="cyan.7">#{order.id}</Text>
    </>
  )
}

const RootLayout = () => {
  const orderMatch = useMatch({from: '/orders/$id', shouldThrow: false})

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
        <Container size={orderMatch ? 'md' : 'lg'} h={56}>
          <Group h="100%" justify="space-between">
            <Group gap="xs">
              <img src={reactLogo} alt="React logo" width={20} height={20} />
              <Text size="sm" fw={600}>React Console</Text>
              <Text size="sm" c="dimmed">/</Text>
              <Text size="sm" c="dimmed">Orders</Text>
              {orderMatch && <OrderCrumb key={orderMatch.params.id} id={orderMatch.params.id} />}
            </Group>
            <Badge color="dark" variant="filled" radius="sm" ff="monospace">
              Best Practices
            </Badge>
          </Group>
        </Container>
      </Box>

      <Outlet />
    </Box>
  )
}

export const Route = createRootRoute({
  component: RootLayout,
})
