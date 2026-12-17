import { ActivatedRouteSnapshot, Routes } from '@angular/router';
import { confirmCloseGuard } from './order/confirm-close.guard';

const orderTitle = (route: ActivatedRouteSnapshot) => `Order #${route.paramMap.get('id')} — Angular Example`;

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./order-list/order-list-page').then((m) => m.OrderListPage),
    title: 'Order List — Angular Example',
  },
  {
    path: 'orders/:id',
    loadComponent: () => import('./order/order-page').then((m) => m.OrderPage),
    title: orderTitle,
    canDeactivate: [confirmCloseGuard],
  },
  { path: '**', redirectTo: '' },
];
