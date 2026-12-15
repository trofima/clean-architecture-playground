import {readable} from 'svelte/store'

export const useIntegration = (makeIntegration, ...options) => {
  const {controller, presentation, present = (model) => model} = makeIntegration(...options)
  const viewModel = readable(present(presentation.get()), (set) => {
    const unsubscribe = presentation.subscribe((model) => set(present(model)))
    controller.initialize()
    return () => unsubscribe()
  })

  return {viewModel, controller}
}
