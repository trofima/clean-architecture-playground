import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { RouterOutlet } from '@angular/router';
import { AppNavigator } from '../../shared/app-navigator';
import { EndReached } from '../../shared/end-reached';
import { Confirmation } from '../../shared/confirmation';
import type { OrderSummary } from '../data-access/order';
import { StatusPill } from '../ui/status-pill';
import { OrderListStore } from './order-list.store';

@Component({
  selector: 'app-order-list',
  imports: [
    CurrencyPipe,
    DatePipe,
    EndReached,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatTableModule,
    RouterOutlet,
    StatusPill,
  ],
  templateUrl: './order-list.html',
  styleUrl: './order-list.css',
})
export class OrderList {
  protected readonly store = inject(OrderListStore);
  readonly #navigator = inject(AppNavigator);
  readonly #confirmation = inject(Confirmation);

  protected readonly orderOpen = signal(false);
  protected readonly columns = ['userName', 'createdDate', 'sum', 'paymentStatus', 'fulfillmentStatus', 'actions'];
  protected readonly trackById = (_index: number, order: OrderSummary) => order.id;

  constructor() {
    this.store.initialize();
  }

  protected open(order: OrderSummary, event: Event) {
    // A key pressed on the nested delete button belongs to that button.
    if (event.type === 'keydown' && event.target !== event.currentTarget) return;
    // Opening by Space would also scroll the page
    event.preventDefault();
    if (!this.store.isRemoving(order.id)) void this.#navigator.openOrder(order.id);
  }

  protected async remove(order: OrderSummary, event: Event) {
    // The delete button sits inside the order row: its click must not open the order too
    event.stopPropagation();
    const confirmed = await this.#confirmation.ask({
      title: 'Remove order?',
      message: 'Are you sure you want to remove this order?',
      confirmLabel: 'Remove',
      tone: 'danger',
    });
    if (confirmed) await this.store.remove(order.id);
  }
}
