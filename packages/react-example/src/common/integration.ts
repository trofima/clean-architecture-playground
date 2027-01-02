import {useEffect, useState, useSyncExternalStore} from 'react'
import {replaceEqualDeep} from '@tanstack/query-core'
import type {PresentationContainer} from '@clean-architecture-playground/core'

export interface IntegrationParts<TPresentation, TViewModel, TController extends {initialize: () => unknown}> {
  controller: TController
  presentation: PresentationContainer<TPresentation>
  present?: (model: TPresentation) => TViewModel
  dispose?: () => void
}

export interface IntegrationState<TViewModel, TController> {
  viewModel: TViewModel | undefined
  controller: TController | undefined
}

export interface ViewModelStore<TViewModel> {
  get: () => TViewModel
  subscribe: (listener: () => void) => () => void
}

// Unchanged parts of the view model keep their identity, so a component that selects one renders only when it changes
const makeViewModelStore = <TViewModel>(initial: TViewModel) => {
  let viewModel = initial
  const listeners = new Set<() => void>()
  return {
    get: () => viewModel,
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    update: (next: TViewModel) => {
      viewModel = replaceEqualDeep(viewModel, next)
      listeners.forEach(listener => listener())
    },
  }
}

// `select` must return a part of the view model, not build a new object
export const useViewModel = <TViewModel, TSelected>(
  store: ViewModelStore<TViewModel>,
  select: (viewModel: TViewModel) => TSelected,
) => useSyncExternalStore(store.subscribe, () => select(store.get()))

export const useIntegrationStore = <
  TPresentation,
  TViewModel,
  TController extends {initialize: () => unknown},
  TArgs extends unknown[],
>(
    makeIntegration: (...args: TArgs) => IntegrationParts<TPresentation, TViewModel, TController>,
    ...options: TArgs
  ) => {
  const [integration, setIntegration] = useState<{store: ViewModelStore<TViewModel>, controller: TController}>()

  useEffect(() => {
    const {
      controller,
      presentation,
      present = (model: TPresentation) => model as unknown as TViewModel,
      dispose = () => {},
    } = makeIntegration(...options)

    const store = makeViewModelStore(present(presentation.get()))
    const unsubscribe = presentation.subscribe((model) => store.update(present(model)))
    setIntegration({store, controller})
    controller.initialize()

    return () => {
      unsubscribe()
      dispose()
    }
  // Created once per mount and kept until unmount; later arguments are ignored (callers remount with `key` to rebuild)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return integration
}

const noStore: ViewModelStore<undefined> = {get: () => undefined, subscribe: () => () => {}}

export const useIntegration = <
  TPresentation,
  TViewModel,
  TController extends {initialize: () => unknown},
  TArgs extends unknown[],
>(
    makeIntegration: (...args: TArgs) => IntegrationParts<TPresentation, TViewModel, TController>,
    ...options: TArgs
  ): IntegrationState<TViewModel, TController> => {
  const integration = useIntegrationStore(makeIntegration, ...options)
  const viewModel = useViewModel<TViewModel | undefined, TViewModel | undefined>(integration?.store ?? noStore, model => model)
  return {viewModel, controller: integration?.controller}
}
