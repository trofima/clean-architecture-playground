import {createContext, useContext} from 'react'
import type {OrderListFacade, makeOrderManagement} from '@clean-architecture-playground/core'
import type {PaperNotifier} from '@/dependencies/notifier'
import type {PaperPrompter} from '@/dependencies/prompter'

export type OrderManagementInstance = ReturnType<typeof makeOrderManagement>

export type AppOrderList = Omit<OrderListFacade, 'render'> & {
  /** Renders the list on the first call only: later calls resolve to that rendering. */
  renderOnce(): Promise<void>
}

export const makeAppOrderList = (orderManagement: OrderManagementInstance): {
  orderList: AppOrderList
  disposeAppOrderList: () => void
} => {
  const {render, dispose, ...rest} = orderManagement.makeOrderList()
  let firstRender: Promise<void> | undefined

  return {
    orderList: {
      ...rest,
      // A screen unmounting stops presenting the list, but the list lives as long as the app
      dispose: () => {},
      renderOnce: () => (firstRender ??= render({pageSize: 10})),
    },
    disposeAppOrderList: dispose,
  }
}

export interface AppDependencies {
  orderManagement: OrderManagementInstance
  orderList: AppOrderList
  notifier: PaperNotifier
  prompter: PaperPrompter
}

export const AppContext = createContext<AppDependencies | null>(null)

export const useAppDependencies = (): AppDependencies => {
  const deps = useContext(AppContext)
  if (!deps) throw new Error('AppContext is not provided')
  return deps
}
