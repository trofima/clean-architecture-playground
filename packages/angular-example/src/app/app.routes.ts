import { ActivatedRouteSnapshot, Routes } from '@angular/router';
import { confirmCloseGuard } from './order/confirm-close.guard';

const orderTitle = (route: ActivatedRouteSnapshot) =>
  `Order #${route.queryParamMap.get('id') ?? ''} — Angular Example`;

export const routes: Routes = [
  { path: '', pathMatch: 'full', title: 'Order List — Angular Example', children: [] },
  {
    path: 'order',
    loadComponent: () => import('./order/order-page').then((m) => m.OrderPage),
    title: orderTitle,
    runGuardsAndResolvers: 'paramsOrQueryParamsChange',
    canDeactivate: [confirmCloseGuard],
  },
  { path: '**', redirectTo: '' },
];
