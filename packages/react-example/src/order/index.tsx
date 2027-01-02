import {useEffect} from 'react'
import {useParams} from '@tanstack/react-router'
import {useAppDependencies} from '@/common/app-context'
import {useIntegrationStore, useViewModel, type ViewModelStore} from '@/common/integration'
import {presentOrder, type OrderViewModel} from './presenter'
import {makeOrderController, type OrderController} from './controller'
import {useOrderBlocker} from './use-order-blocker'
import {OrderView, SaveButton, ShippingAddress, StatusFields} from './view'

interface ConnectedProps {
  store: ViewModelStore<OrderViewModel>
  controller: OrderController
}

// The parts that change while the order is edited are connected on their own, so an edit renders only them

const ConnectedSaveButton = ({store}: Pick<ConnectedProps, 'store'>) =>
  <SaveButton {...useViewModel(store, model => model.saveButton)} />

const ConnectedStatusFields = ({store, controller}: ConnectedProps) => {
  const statuses = useViewModel(store, model => model.content?.statuses)
  return statuses ? <StatusFields statuses={statuses} controller={controller} /> : null
}

const ConnectedShippingAddress = ({store, controller}: ConnectedProps) => {
  const address = useViewModel(store, model => model.content?.address)
  return address ? <ShippingAddress address={address} controller={controller} /> : null
}

const ConnectedOrderView = ({store, controller}: ConnectedProps) => (
  <OrderView
    state={useViewModel(store, model => model.state)}
    saving={useViewModel(store, model => model.saving)}
    backButton={useViewModel(store, model => model.backButton)}
    error={useViewModel(store, model => model.error)}
    heading={useViewModel(store, model => model.content?.heading)}
    inspector={useViewModel(store, model => model.content?.inspector)}
    saveButton={<ConnectedSaveButton store={store} />}
    statusFields={<ConnectedStatusFields store={store} controller={controller} />}
    shippingAddress={<ConnectedShippingAddress store={store} controller={controller} />}
    controller={controller}
  />
)

const OrderScreen = ({orderId}: {orderId: string}) => {
  const {orderManagement} = useAppDependencies()

  useEffect(() => {
    document.title = `Order #${orderId} — React Example`
  }, [orderId])

  const makeOrderIntegration = (id: string) => {
    const order = orderManagement.makeOrder()

    return {
      controller: makeOrderController(order, id),
      presentation: order.presentation,
      present: presentOrder,
      dispose: () => order.dispose(),
    }
  }

  const integration = useIntegrationStore(makeOrderIntegration, orderId)

  useOrderBlocker(integration?.controller)

  return integration ? <ConnectedOrderView {...integration} /> : null
}

export const OrderPage = () => {
  const {id} = useParams({from: '/orders/$id'})
  return <OrderScreen key={id} orderId={id} />
}
