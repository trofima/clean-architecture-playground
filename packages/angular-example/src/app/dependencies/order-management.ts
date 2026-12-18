import { InjectionToken, inject } from '@angular/core';
import { makeOrderManagement } from '@clean-architecture-playground/core';
import { orderStore, userStore } from '@clean-architecture-playground/dummy-dependencies';
import { AngularNavigator } from './navigator';
import { AngularNotifier } from './notifier';

export type OrderManagementInstance = ReturnType<typeof makeOrderManagement>;

export const ORDER_MANAGEMENT = new InjectionToken<OrderManagementInstance>('ORDER_MANAGEMENT', {
  providedIn: 'root',
  factory: () => makeOrderManagement({
    orderStore,
    userStore,
    notifier: inject(AngularNotifier),
    navigator: inject(AngularNavigator),
  }),
});
