import {useEffect, useRef, type KeyboardEvent, type MouseEvent} from 'react'
import {
  ActionIcon,
  Alert,
  Avatar,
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
import {useNavigate} from '@tanstack/react-router'
import {AlertCircle, RefreshCw, Trash2} from 'lucide-react'
import reactLogo from '@/assets/react-logo.svg'
import {useUiStore} from '@/shared/confirmation-store'
import {formatCurrency, formatDate} from '@/shared/formatters'
import {notifyError} from '@/shared/notifications'
import type {OrderSummary} from '../data-access/order'
import {toApiError} from '../data-access/orders-api'
import {PAGE_SIZE, useOrdersListQuery, useRemoveOrderMutation} from '../data-access/queries'

const SKELETON_ROWS = [0, 1, 2, 3, 4]

const isPositiveStatus = (status: string) => status === 'paid' || status === 'fulfilled'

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

  const sentinelRef = useRef<HTMLDivElement | null>(null)
  const loadMoreRef = useRef(handleLoadMore)

  useEffect(() => {
    loadMoreRef.current = handleLoadMore
  })

  useEffect(() => {
    const node = sentinelRef.current
    if (!canLoadMore || !node || typeof IntersectionObserver === 'undefined') return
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
  }, [canLoadMore])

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
              Best Practices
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
            disabled={isLoading}
            leftSection={<RefreshCw size={15} className={isLoading ? 'spin' : undefined} />}
            onClick={() => void handleRefresh()}
          >
            {isLoading ? 'Refreshing...' : 'Refresh'}
          </Button>
        </Group>

        <SimpleGrid cols={{base: 1, sm: 3}} spacing="sm" mb="lg">
          <Paper withBorder p="md" radius="md">
            <Text size="xs" tt="uppercase" c="dimmed" ff="monospace">Total Orders</Text>
            <Text size="xl" fw={700} ff="monospace" className="tabular-nums" mt={4}>{total}</Text>
          </Paper>
          <Paper withBorder p="md" radius="md">
            <Text size="xs" tt="uppercase" c="dimmed" ff="monospace">Loaded Rows</Text>
            <Text size="xl" fw={700} ff="monospace" className="tabular-nums" mt={4}>{orders.length}</Text>
          </Paper>
          <Paper withBorder p="md" radius="md">
            <Text size="xs" tt="uppercase" c="dimmed" ff="monospace">Page Progress</Text>
            <Text size="xl" fw={700} ff="monospace" c="cyan.7" className="tabular-nums" mt={4}>
              {currentPage}/{totalPages}
            </Text>
          </Paper>
        </SimpleGrid>

        <Card withBorder padding={0} radius="md" role="region" aria-label="Order list">
          {isLoading && <Progress value={100} animated size={3} radius={0} color="cyan" />}

          {loadError ? (
            <Box p="lg">
              <Alert color="red" variant="light" title="Failed to load orders" icon={<AlertCircle size={18} />}>
                {loadError.message}{loadError.code ? ` (${loadError.code})` : ''}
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
                  {isFirstLoad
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
                    : orders.map((order) => {
                      const isRemoving = removingIds.includes(order.id)
                      const initial = order.userName?.charAt(0).toUpperCase() ?? '?'
                      return (
                        <Table.Tr
                          key={order.id}
                          tabIndex={0}
                          aria-busy={isRemoving || undefined}
                          style={{cursor: isRemoving ? 'default' : 'pointer', opacity: isRemoving ? 0.6 : 1}}
                          onClick={() => openOrder(order)}
                          onKeyDown={(event) => handleRowKeyDown(order, event)}
                        >
                          <Table.Td>
                            <Group gap="sm" wrap="nowrap">
                              <Avatar size={28} radius="sm" color="dark" variant="filled" aria-hidden="true">
                                {initial}
                              </Avatar>
                              <Group gap={6} wrap="nowrap">
                                <Text size="sm" fw={500}>{order.userName ?? ''}</Text>
                                <Badge size="xs" variant="light" color="gray" ff="monospace">
                                  #{order.id}
                                </Badge>
                              </Group>
                            </Group>
                          </Table.Td>
                          <Table.Td>
                            <Text size="xs" c="dimmed" ff="monospace" className="tabular-nums">
                              {formatDate(order.createdDate)}
                            </Text>
                          </Table.Td>
                          <Table.Td>
                            <Text size="sm" fw={600} ff="monospace" className="tabular-nums">
                              {formatCurrency(order.sum)}
                            </Text>
                          </Table.Td>
                          <Table.Td>
                            <Badge
                              variant="dot"
                              color={isPositiveStatus(order.paymentStatus) ? 'cyan' : 'yellow'}
                              tt="capitalize"
                              radius="sm"
                            >
                              {order.paymentStatus}
                            </Badge>
                          </Table.Td>
                          <Table.Td>
                            <Badge
                              variant="dot"
                              color={isPositiveStatus(order.fulfillmentStatus) ? 'cyan' : 'yellow'}
                              tt="capitalize"
                              radius="sm"
                            >
                              {order.fulfillmentStatus}
                            </Badge>
                          </Table.Td>
                          <Table.Td ta="right">
                            {isRemoving ? (
                              <Loader size={16} role="progressbar" aria-label="Removing order" />
                            ) : (
                              <ActionIcon
                                variant="subtle"
                                color="red"
                                aria-label="Delete order"
                                onClick={(event) => void handleRemove(order, event)}
                              >
                                <Trash2 size={16} />
                              </ActionIcon>
                            )}
                          </Table.Td>
                        </Table.Tr>
                      )
                    })}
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
                Page {currentPage}/{totalPages}
              </Text>
              <Group gap="sm">
                <Text size="xs" c="dimmed" ff="monospace" className="tabular-nums">
                  {orders.length} of {total}
                </Text>
                {isLoadingMore && (
                  <Group gap={6} role="status">
                    <Loader size={14} />
                    <Text size="xs" fw={500} c="dimmed">Loading more...</Text>
                  </Group>
                )}
              </Group>
            </Group>
          </Box>
        </Card>
        {canLoadMore && <div ref={sentinelRef} aria-hidden="true" style={{height: 1}} />}
      </Container>
    </Box>
  )
}
