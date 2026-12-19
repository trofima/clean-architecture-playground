import {useRef, useState} from 'react'
import {usePreventRemove} from 'expo-router'
import {useAppDependencies} from '@/common/app-context'
import {useIntegration} from '@/common/integration'
import {presentOrder} from './presenter'
import {OrderView, type OrderController} from './view'

export const OrderScreen = ({orderId}: {orderId: string}) => {
  const {orderManagement} = useAppDependencies()
  const [hasEdits, setHasEdits] = useState(false)
  const askingRef = useRef(false)

  const makeOrderIntegration = (id: string) => {
    const order = orderManagement.makeOrder()

    const controller: OrderController = {
      initialize: () => order.render(id),
      change: (field, value) => {
        setHasEdits(true)
        order.changeField(field, value)
      },
      close: () => order.close(),
      confirmClose: () => order.confirmClose(),
      save: () => order.save(),
    }

    return {
      controller,
      presentation: order.presentation,
      present: presentOrder,
      dispose: () => order.dispose(),
    }
  }

  const {viewModel, controller} = useIntegration(makeOrderIntegration, orderId)
  const controllerRef = useRef(controller)
  controllerRef.current = controller

  // Ask core to confirm leaving however the user leaves (header Back, hardware back, or browser back)
  const disablePrevention = usePreventRemove(hasEdits, ({repeat}) => {
    if (!controllerRef.current || askingRef.current) return
    askingRef.current = true

    void controllerRef.current.confirmClose().then((canLeave) => {
      askingRef.current = false
      if (!canLeave) return
      setHasEdits(false)
      disablePrevention()
      repeat()
    })
  })

  return viewModel && controller ? <OrderView viewModel={viewModel} controller={controller} /> : null
}
