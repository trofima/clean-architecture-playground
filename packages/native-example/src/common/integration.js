export const useIntegration = (makeIntegration, ...options) => {
  const {controller, presentation, present = (model) => model, dispose = () => {}} = makeIntegration(...options)

  const viewModel = {
    subscribe(subscriber) {
      subscriber(present(presentation.get()))
      const unsubscribe = presentation.subscribe((model) => subscriber(present(model)))
      controller.initialize()
      return () => {
        unsubscribe()
        dispose()
      }
    },
  }

  return {viewModel, controller}
}
