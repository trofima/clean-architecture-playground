import { ActivatedRouteSnapshot, Routes } from '@angular/router';
import { OrderPage } from './order/order-page';

const orderTitle = (route: ActivatedRouteSnapshot) =>
  `Order #${route.queryParamMap.get('id') ?? ''} — Angular Example`;

export const routes: Routes = [
  { path: '', pathMatch: 'full', title: 'Order List — Angular Example', children: [] },
  { path: 'order', component: OrderPage, title: orderTitle, runGuardsAndResolvers: 'paramsOrQueryParamsChange' },
  { path: '**', redirectTo: '' },
];
