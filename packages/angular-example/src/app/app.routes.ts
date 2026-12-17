import { ActivatedRouteSnapshot, Routes } from '@angular/router';
import { confirmCloseGuard } from './order/confirm-close.guard';

const orderTitle = (route: ActivatedRouteSnapshot) =>
  `Order #${route.queryParamMap.get('id') ?? ''} — Angular Example`;

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./order-list/order-list-page').then((m) => m.OrderListPage),
    title: 'Order List — Angular Example',
  },
  {
    path: 'order',
    loadComponent: () => import('./order/order-page').then((m) => m.OrderPage),
    title: orderTitle,
    runGuardsAndResolvers: 'paramsOrQueryParamsChange',
    canDeactivate: [confirmCloseGuard],
  },
  { path: '**', redirectTo: '' },
];
