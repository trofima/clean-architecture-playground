import { NgModule } from '@angular/core';
import { ActivatedRouteSnapshot, RouterModule, Routes } from '@angular/router';
import { OrderPage } from './order';

const orderTitle = (route: ActivatedRouteSnapshot) =>
  `Order #${route.queryParamMap.get('id') ?? ''} — Angular Example`;

export const routes: Routes = [
  { path: '', pathMatch: 'full', title: 'Order List — Angular Example', children: [] },
  { path: 'order', component: OrderPage, title: orderTitle, runGuardsAndResolvers: 'paramsOrQueryParamsChange' },
  { path: '**', redirectTo: '' },
];

@NgModule({
  imports: [RouterModule.forRoot(routes, {
    scrollPositionRestoration: 'enabled',
    bindToComponentInputs: true,
  })],
  exports: [RouterModule],
})
export class AppRoutingModule { }
