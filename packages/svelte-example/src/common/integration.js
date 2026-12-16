import {readable} from 'svelte/store'

export const useIntegration = (makeIntegration, ...options) => {
  const {controller, presentation, present = (model) => model, dispose = () => {}} = makeIntegration(...options)
  const viewModel = readable(present(presentation.get()), (set) => {
    const unsubscribe = presentation.subscribe((model) => set(present(model)))
    controller.initialize()
    return () => {
      unsubscribe()
      dispose()
    }
  })

  return {viewModel, controller}
}
