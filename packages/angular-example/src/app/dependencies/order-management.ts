import { InjectionToken, inject } from '@angular/core';
import { OrderManagement } from '@clean-architecture-playground/core';
import { orderStore, userStore, notifier } from '@clean-architecture-playground/dummy-dependencies';
import { AngularNavigator } from './navigator';

export type OrderManagementInstance = ReturnType<typeof OrderManagement>;

export const ORDER_MANAGEMENT = new InjectionToken<OrderManagementInstance>('ORDER_MANAGEMENT', {
  providedIn: 'root',
  factory: () => OrderManagement({
    orderStore,
    userStore,
    notifier,
    navigator: inject(AngularNavigator),
  }),
});
