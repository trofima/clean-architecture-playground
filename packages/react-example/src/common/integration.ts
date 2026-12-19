import {useEffect, useRef, useState} from 'react'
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
  const makeRef = useRef(makeIntegration)
  const optionsRef = useRef(options)
  makeRef.current = makeIntegration
  optionsRef.current = options

  useEffect(() => {
    const {
      controller,
      presentation,
      present = (model: TPresentation) => model as unknown as TViewModel,
      dispose = () => {},
    } = makeRef.current(...optionsRef.current)

    setState({viewModel: present(presentation.get()), controller})
    const unsubscribe = presentation.subscribe((model) => {
      setState({viewModel: present(model), controller})
    })
    controller.initialize()

    return () => {
      unsubscribe()
      dispose()
    }
  }, [])

  return state
}
