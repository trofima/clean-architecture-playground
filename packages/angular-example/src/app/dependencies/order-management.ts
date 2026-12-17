import { InjectionToken, inject } from '@angular/core';
import { OrderManagement } from '@clean-architecture-playground/core';
import { orderStore, userStore } from '@clean-architecture-playground/dummy-dependencies';
import { AngularNavigator } from './navigator';
import { AngularNotifier } from './notifier';

export type OrderManagementInstance = ReturnType<typeof OrderManagement>;

export const ORDER_MANAGEMENT = new InjectionToken<OrderManagementInstance>('ORDER_MANAGEMENT', {
  providedIn: 'root',
  factory: () => OrderManagement({
    orderStore,
    userStore,
    notifier: inject(AngularNotifier),
    navigator: inject(AngularNavigator),
  }),
});
