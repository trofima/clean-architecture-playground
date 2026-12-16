import { DestroyRef, Signal, inject, signal } from '@angular/core';
import type { PresentationContainer } from '@clean-architecture-playground/core';

export interface IntegrationParts<P, VM, C> {
  controller: C;
  presentation: Pick<PresentationContainer<P>, 'get' | 'subscribe'>;
  present: (presentation: P) => VM;
  initialize: () => unknown;
  dispose: () => void;
}

export interface Integration<VM, C> {
  viewModel: Signal<VM>;
  controller: C;
}

// Connects a core facade to the view for the lifetime of the current injection context:
// the presented view model is a signal, so only the views reading it are refreshed on change.
export const injectIntegration = <P, VM, C>(
  makeIntegration: () => IntegrationParts<P, VM, C>,
): Integration<VM, C> => {
  const { controller, presentation, present, initialize, dispose } = makeIntegration();
  const viewModel = signal(presentation.get(present));
  const unsubscribe = presentation.subscribe((model) => viewModel.set(present(model)));

  inject(DestroyRef).onDestroy(() => {
    unsubscribe();
    dispose();
  });
  initialize();

  return { viewModel: viewModel.asReadonly(), controller };
};
