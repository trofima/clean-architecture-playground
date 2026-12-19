import {useEffect, useRef} from 'react'
import {
  Alert,
  Badge,
  Box,
  Button,
  Card,
  Container,
  Group,
  Loader,
  Paper,
  Progress,
  SimpleGrid,
  Skeleton,
  Table,
  Text,
  Title,
} from '@mantine/core'
import {AlertCircle, RefreshCw} from 'lucide-react'
import reactLogo from '@/assets/react-logo.svg'
import {OrderListItem, type OrderListController} from './OrderListItem'
import type {OrderListViewModel} from './presenter'

const SKELETON_ROWS = [0, 1, 2, 3, 4]

interface OrderListViewProps {
  viewModel: OrderListViewModel
  controller: OrderListController
}

export const OrderListView = ({viewModel, controller}: OrderListViewProps) => {
  const sentinelRef = useRef<HTMLDivElement | null>(null)
  const loadMoreRef = useRef(controller.loadMore)

  useEffect(() => {
    loadMoreRef.current = controller.loadMore
  }, [controller.loadMore])

  useEffect(() => {
    const node = sentinelRef.current
    if (!viewModel.canLoadMore || !node || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        observer.disconnect()
        void loadMoreRef.current()
      },
      {rootMargin: '50px'},
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [viewModel.canLoadMore])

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
        <Container size="lg" h={56}>
          <Group h="100%" justify="space-between">
            <Group gap="xs">
              <img src={reactLogo} alt="React logo" width={20} height={20} />
              <Text size="sm" fw={600}>React Console</Text>
              <Text size="sm" c="dimmed">/</Text>
              <Text size="sm" c="dimmed">Orders</Text>
            </Group>
            <Badge color="dark" variant="filled" radius="sm" ff="monospace">
              Clean Architecture
            </Badge>
          </Group>
        </Container>
      </Box>

      <Container component="main" size="lg" py="xl">
        <Group component="header" justify="space-between" align="flex-end" mb="lg" wrap="wrap" gap="md">
          <Box>
            <Title order={1} size="h2">Orders</Title>
            <Text size="sm" c="dimmed" mt={4}>
              Manage orders and their payment and fulfillment status
            </Text>
          </Box>

          <Button
            size="sm"
            color="dark"
            disabled={viewModel.loading}
            leftSection={<RefreshCw size={15} className={viewModel.loading ? 'spin' : undefined} />}
            onClick={() => void controller.refresh()}
          >
            {viewModel.loading ? 'Refreshing...' : 'Refresh'}
          </Button>
        </Group>

        <SimpleGrid cols={{base: 1, sm: 3}} spacing="sm" mb="lg">
          <Paper withBorder p="md" radius="md">
            <Text size="xs" tt="uppercase" c="dimmed" ff="monospace">Total Orders</Text>
            <Text size="xl" fw={700} ff="monospace" className="tabular-nums" mt={4}>{viewModel.total}</Text>
          </Paper>
          <Paper withBorder p="md" radius="md">
            <Text size="xs" tt="uppercase" c="dimmed" ff="monospace">Loaded Rows</Text>
            <Text size="xl" fw={700} ff="monospace" className="tabular-nums" mt={4}>{viewModel.displayed}</Text>
          </Paper>
          <Paper withBorder p="md" radius="md">
            <Text size="xs" tt="uppercase" c="dimmed" ff="monospace">Page Progress</Text>
            <Text size="xl" fw={700} ff="monospace" c="cyan.7" className="tabular-nums" mt={4}>
              {viewModel.currentPage}/{viewModel.totalPages}
            </Text>
          </Paper>
        </SimpleGrid>

        <Card withBorder padding={0} radius="md" role="region" aria-label="Order list">
          {viewModel.loading && <Progress value={100} animated size={3} radius={0} color="cyan" />}

          {viewModel.error ? (
            <Box p="lg">
              <Alert color="red" variant="light" title="Failed to load orders" icon={<AlertCircle size={18} />}>
                {viewModel.error.message}{viewModel.error.code ? ` (${viewModel.error.code})` : ''}
              </Alert>
            </Box>
          ) : (
            <Table.ScrollContainer minWidth={640}>
              <Table highlightOnHover verticalSpacing="sm" horizontalSpacing="md">
                <Table.Thead bg="gray.0">
                  <Table.Tr>
                    <Table.Th><Text size="xs" fw={600} ff="monospace" c="dimmed">User</Text></Table.Th>
                    <Table.Th><Text size="xs" fw={600} ff="monospace" c="dimmed">Created</Text></Table.Th>
                    <Table.Th><Text size="xs" fw={600} ff="monospace" c="dimmed">Sum</Text></Table.Th>
                    <Table.Th><Text size="xs" fw={600} ff="monospace" c="dimmed">Payment</Text></Table.Th>
                    <Table.Th><Text size="xs" fw={600} ff="monospace" c="dimmed">Fulfillment</Text></Table.Th>
                    <Table.Th w={56} ta="right">
                      <span className="sr-only">Actions</span>
                    </Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {viewModel.isFirstLoad
                    ? SKELETON_ROWS.map((index) => (
                      <Table.Tr key={index} aria-hidden="true">
                        <Table.Td>
                          <Group gap="sm">
                            <Skeleton height={28} width={28} radius="sm" />
                            <Skeleton height={16} width={144} />
                          </Group>
                        </Table.Td>
                        <Table.Td><Skeleton height={16} width={112} /></Table.Td>
                        <Table.Td><Skeleton height={16} width={64} /></Table.Td>
                        <Table.Td><Skeleton height={20} width={68} radius="sm" /></Table.Td>
                        <Table.Td><Skeleton height={20} width={84} radius="sm" /></Table.Td>
                        <Table.Td />
                      </Table.Tr>
                    ))
                    : viewModel.list.map((order) => (
                      <OrderListItem key={order.id} itemData={order} controller={controller} />
                    ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          )}

          <Box
            component="footer"
            px="md"
            py="sm"
            bg="gray.0"
            style={{borderTop: '1px solid var(--mantine-color-gray-2)'}}
          >
            <Group justify="space-between">
              <Text size="xs" c="dimmed" ff="monospace" className="tabular-nums">
                Page {viewModel.currentPage}/{viewModel.totalPages}
              </Text>
              <Group gap="sm">
                <Text size="xs" c="dimmed" ff="monospace" className="tabular-nums">
                  {viewModel.displayed} of {viewModel.total}
                </Text>
                {viewModel.isLoadingMore && (
                  <Group gap={6} role="status">
                    <Loader size={14} />
                    <Text size="xs" fw={500} c="dimmed">Loading more...</Text>
                  </Group>
                )}
              </Group>
            </Group>
          </Box>
        </Card>
        {viewModel.canLoadMore && <div ref={sentinelRef} aria-hidden="true" style={{height: 1}} />}
      </Container>
    </Box>
  )
}
