import {useEffect, useState} from 'react'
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

export const useIntegration = <
  TPresentation,
  TViewModel,
  TController extends {initialize: () => unknown},
  TArgs extends unknown[],
>(
    makeIntegration: (...args: TArgs) => IntegrationParts<TPresentation, TViewModel, TController>,
    ...options: TArgs
  ): IntegrationState<TViewModel, TController> => {
  const [state, setState] = useState<IntegrationState<TViewModel, TController>>({
    viewModel: undefined,
    controller: undefined,
  })

  useEffect(() => {
    const {
      controller,
      presentation,
      present = (model: TPresentation) => model as unknown as TViewModel,
      dispose = () => {},
    } = makeIntegration(...options)

    setState({viewModel: present(presentation.get()), controller})
    const unsubscribe = presentation.subscribe((model) => {
      // Unchanged parts of the view model keep their identity, so memoized components can skip rendering
      setState((state) => ({...state, viewModel: replaceEqualDeep(state.viewModel, present(model))}))
    })
    controller.initialize()

    return () => {
      unsubscribe()
      dispose()
    }
  // Created once per mount and kept until unmount; later arguments are ignored (callers remount with `key` to rebuild)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return state
}
