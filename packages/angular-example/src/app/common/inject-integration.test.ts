import { expect } from 'vitest';
import { EnvironmentInjector, createEnvironmentInjector, runInInjectionContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { PresentationContainer } from '@clean-architecture-playground/core';
import { injectIntegration } from './inject-integration';

suite('injectIntegration', () => {
  test('present the current model, initialize, follow updates and clean up when the context is destroyed', () => {
    const presentation = makeStubPresentation({ count: 1 });
    const controller = { act: () => {} };
    let initCount = 0;
    let disposedWithSubscribers: number | undefined;
    const scope = createEnvironmentInjector([], TestBed.inject(EnvironmentInjector));

    const integration = runInInjectionContext(scope, () => injectIntegration(() => ({
      controller,
      presentation,
      present: ({ count }) => ({ label: `Count: ${count}` }),
      initialize: () => {
        initCount += 1;
      },
      dispose: () => {
        disposedWithSubscribers = presentation.subscriberCount();
      },
    })));

    expect(integration.controller).toBe(controller);
    expect(integration.viewModel()).toEqual({ label: 'Count: 1' });
    expect(initCount).toBe(1);
    expect(presentation.subscriberCount()).toBe(1);

    presentation.emit({ count: 2 });
    expect(integration.viewModel()).toEqual({ label: 'Count: 2' });

    scope.destroy();
    expect(presentation.subscriberCount()).toBe(0);
    expect(disposedWithSubscribers, 'unsubscribed before disposing').toBe(0);

    presentation.emit({ count: 3 });
    expect(integration.viewModel()).toEqual({ label: 'Count: 2' });
  });
});

const makeStubPresentation = <T>(initial: T) => {
  let value = initial;
  const subscribers = new Set<(value: T, previous: T) => void>();
  // Like core's presentation (an AtomView): get takes an optional selector with its arguments
  const get = (selector = (current: T) => current as unknown, ...args: unknown[]) =>
    (selector as (current: T, ...args: unknown[]) => unknown)(value, ...args);

  return {
    get: get as PresentationContainer<T>['get'],
    subscribe: (subscriber: (value: T, previous: T) => void) => {
      subscribers.add(subscriber);
      return () => {
        subscribers.delete(subscriber);
      };
    },
    emit: (nextValue: T) => {
      const previous = value;
      value = nextValue;
      subscribers.forEach((subscriber) => subscriber(value, previous));
    },
    subscriberCount: () => subscribers.size,
  };
};
