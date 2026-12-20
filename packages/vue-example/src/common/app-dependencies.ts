import {inject, type InjectionKey} from 'vue'
import type {OrderListFacade, makeOrderManagement} from '@clean-architecture-playground/core'
import type {VuePrompter} from '@/dependencies/prompter'

export type OrderManagementInstance = ReturnType<typeof makeOrderManagement>

export type AppOrderList = Omit<OrderListFacade, 'render'> & {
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
      dispose: () => {},
      renderOnce: () => (firstRender ??= render({pageSize: 10})),
    },
    disposeAppOrderList: dispose,
  }
}

export interface AppDependencies {
  orderManagement: OrderManagementInstance
  orderList: AppOrderList
  prompter: VuePrompter
}

export const APP_DEPENDENCIES: InjectionKey<AppDependencies> = Symbol('APP_DEPENDENCIES')

export const useAppDependencies = (): AppDependencies => {
  const deps = inject(APP_DEPENDENCIES)
  if (!deps) throw new Error('APP_DEPENDENCIES is not provided')
  return deps
}
