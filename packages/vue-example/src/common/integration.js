import {onScopeDispose, shallowRef} from 'vue'

export const useIntegration = (makeIntegration, ...options) => {
  const {controller, presentation, present = (model) => model, dispose = () => {}} = makeIntegration(...options)
  const viewModel = shallowRef(present(presentation.get()))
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
