import {onScopeDispose, shallowRef, type ShallowRef} from 'vue'
import type {PresentationContainer} from '@clean-architecture-playground/core'

export interface IntegrationParts<TPresentation, TViewModel, TController extends {initialize: () => unknown}> {
  controller: TController
  presentation: PresentationContainer<TPresentation>
  present?: (model: TPresentation) => TViewModel
  dispose?: () => void
}

export const useIntegration = <
  TPresentation,
  TViewModel,
  TController extends {initialize: () => unknown},
  TArgs extends unknown[],
>(
    makeIntegration: (...args: TArgs) => IntegrationParts<TPresentation, TViewModel, TController>,
    ...options: TArgs
  ): {viewModel: ShallowRef<TViewModel>, controller: TController} => {
  const {
    controller,
    presentation,
    present = (model: TPresentation) => model as unknown as TViewModel,
    dispose = () => {},
  } = makeIntegration(...options)

  const viewModel = shallowRef<TViewModel>(present(presentation.get()))
  const unsubscribe = presentation.subscribe((model) => {
    viewModel.value = present(model)
  })
  controller.initialize()

  onScopeDispose(() => {
    unsubscribe()
    dispose()
  })

  return {viewModel, controller}
}
