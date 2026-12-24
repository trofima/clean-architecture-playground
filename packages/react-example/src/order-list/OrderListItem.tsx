import type {OrderListController} from './controller'
import {ActionIcon, Avatar, Badge, Group, Loader, Table, Text} from '@mantine/core'
import {Trash2} from 'lucide-react'
import type {PresentedOrderListItem} from './presenter'

interface OrderListItemProps {
  itemData: PresentedOrderListItem
  controller: OrderListController
}

const StatusBadge = ({label, tone}: {label: string, tone: 'success' | 'pending'}) => (
  <Badge
    variant="dot"
    color={tone === 'success' ? 'cyan' : 'yellow'}
    tt="capitalize"
    radius="sm"
  >
    {label}
  </Badge>
)

export const OrderListItem = ({itemData, controller}: OrderListItemProps) => {
  return (
    <Table.Tr
      tabIndex={0}
      aria-busy={itemData.updating || undefined}
      style={{cursor: itemData.updating ? 'default' : 'pointer', opacity: itemData.updating ? 0.6 : 1}}
      onClick={() => void controller.open(itemData)}
      onKeyDown={(event) => void controller.openByKey(itemData, event)}
    >
      <Table.Td>
        <Group gap="sm" wrap="nowrap">
          <Avatar size={28} radius="sm" color="dark" variant="filled" aria-hidden="true">
            {itemData.userInitial || '?'}
          </Avatar>
          <Group gap={6} wrap="nowrap">
            <Text size="sm" fw={500}>{itemData.userName}</Text>
            <Badge size="xs" variant="light" color="gray" ff="monospace">
              #{itemData.id}
            </Badge>
          </Group>
        </Group>
      </Table.Td>
      <Table.Td>
        <Text size="xs" c="dimmed" ff="monospace" className="tabular-nums">{itemData.createdDate}</Text>
      </Table.Td>
      <Table.Td>
        <Text size="sm" fw={600} ff="monospace" className="tabular-nums">{itemData.sum}</Text>
      </Table.Td>
      <Table.Td>
        <StatusBadge label={itemData.paymentStatus} tone={itemData.paymentTone} />
      </Table.Td>
      <Table.Td>
        <StatusBadge label={itemData.fulfillmentStatus} tone={itemData.fulfillmentTone} />
      </Table.Td>
      <Table.Td ta="right">
        {itemData.updating ? (
          <Loader size={16} role="progressbar" aria-label="Removing order" />
        ) : (
          <ActionIcon
            variant="subtle"
            color="red"
            aria-label="Delete order"
            onClick={(event) => void controller.remove(itemData, event)}
          >
            <Trash2 size={16} />
          </ActionIcon>
        )}
      </Table.Td>
    </Table.Tr>
  )
}
