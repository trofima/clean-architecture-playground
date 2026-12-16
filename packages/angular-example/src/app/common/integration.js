import {Observable, shareReplay} from 'rxjs'

export const useIntegration = (makeIntegration, ...options) => {
  const {controller, presentation, present = (model) => model, dispose = () => {}} = makeIntegration(...options)
  const viewModel$ = new Observable((subscriber) => {
    subscriber.next(present(presentation.get()))
    const unsubscribe = presentation.subscribe((model) => subscriber.next(present(model)))
    controller.initialize()

    return () => {
      unsubscribe()
      dispose()
    }
  }).pipe(shareReplay({bufferSize: 1, refCount: true}))

  return {viewModel$, controller}
}
