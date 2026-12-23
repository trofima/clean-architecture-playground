import {inject, type InjectionKey} from 'vue'
import type {makeOrderManagement} from '@clean-architecture-playground/core'
import type {VuePrompter} from '@/dependencies/prompter'

export type OrderManagementInstance = ReturnType<typeof makeOrderManagement>

export interface AppDependencies {
  orderManagement: OrderManagementInstance
  prompter: VuePrompter
}

export const APP_DEPENDENCIES: InjectionKey<AppDependencies> = Symbol('APP_DEPENDENCIES')

export const useAppDependencies = (): AppDependencies => {
  const deps = inject(APP_DEPENDENCIES)
  if (!deps) throw new Error('APP_DEPENDENCIES is not provided')
  return deps
}
