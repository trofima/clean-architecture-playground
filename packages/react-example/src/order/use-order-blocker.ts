import {useBlocker} from '@tanstack/react-router'
import type {OrderController} from './controller'

export const useOrderBlocker = (controller: Pick<OrderController, 'confirmClose'> | undefined) => {
  useBlocker({
    shouldBlockFn: async () => controller ? !await controller.confirmClose() : false,
    enableBeforeUnload: false,
  })
}
