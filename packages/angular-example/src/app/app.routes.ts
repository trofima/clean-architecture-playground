import { ActivatedRouteSnapshot, Routes } from '@angular/router';
import { confirmCloseGuard } from './order/confirm-close.guard';

const orderTitle = (route: ActivatedRouteSnapshot) => `Order #${route.paramMap.get('id')} — Angular Example`;

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./order-list/order-list-page').then((m) => m.OrderListPage),
    title: 'Order List — Angular Example',
    children: [
      {
        path: 'orders/:id',
        loadComponent: () => import('./order/order-modal').then((m) => m.OrderModal),
        title: orderTitle,
        canDeactivate: [confirmCloseGuard],
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
