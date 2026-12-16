import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { OrderListPage } from './order-list';
import { OrderListItemComponent } from './order-list/order-list-item.component';
import { OrderPage } from './order';

@NgModule({
  declarations: [
    AppComponent,
    OrderListPage,
    OrderListItemComponent,
    OrderPage,
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
  ],
  providers: [],
  bootstrap: [AppComponent],
})
export class AppModule { }
