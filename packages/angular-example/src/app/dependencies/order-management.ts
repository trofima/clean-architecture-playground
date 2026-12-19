import { InjectionToken, inject } from '@angular/core';
import { makeOrderManagement } from '@clean-architecture-playground/core';
import { AngularNavigator } from './navigator';
import { AngularNotifier } from './notifier';
import { HttpOrderStore } from './http-order-store';
import { HttpUserStore } from './http-user-store';

export type OrderManagementInstance = ReturnType<typeof makeOrderManagement>;

export const ORDER_MANAGEMENT = new InjectionToken<OrderManagementInstance>('ORDER_MANAGEMENT', {
  providedIn: 'root',
  factory: () => makeOrderManagement({
    orderStore: inject(HttpOrderStore),
    userStore: inject(HttpUserStore),
    notifier: inject(AngularNotifier),
    navigator: inject(AngularNavigator),
  }),
});
