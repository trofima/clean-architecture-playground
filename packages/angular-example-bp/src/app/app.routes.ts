import type { Routes } from '@angular/router';
import { unsavedChangesGuard } from './orders/order-detail/unsaved-changes.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./orders/order-list/order-list').then((m) => m.OrderList),
    title: 'Order List',
  },
  {
    path: 'orders/:id',
    loadComponent: () => import('./orders/order-detail/order-detail').then((m) => m.OrderDetail),
    title: (route) => `Order #${route.paramMap.get('id')}`,
    canDeactivate: [unsavedChangesGuard],
  },
  { path: '**', redirectTo: '' },
];
