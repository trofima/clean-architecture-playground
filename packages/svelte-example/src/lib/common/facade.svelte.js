import {untrack} from 'svelte'

// Connects a core facade's presentation to the component being initialized, while it is mounted:
// the presented view model is the component's state, so only what reads it is updated on change.
// The facade is initialized once the component is mounted, and disposed with it if the component owns it.
export const connectFacade = ({presentation, present, initialize, dispose}) => {
  let viewModel = $state.raw(present(presentation.get()))

  $effect(() => untrack(() => {
    // It may have changed since the component was initialized
    viewModel = present(presentation.get())
    const unsubscribe = presentation.subscribe((model) => viewModel = present(model))
    initialize()
    return () => {
      unsubscribe()
      dispose?.()
    }
  }))

  return {
    get viewModel() {
      return viewModel
    },
  }
}
