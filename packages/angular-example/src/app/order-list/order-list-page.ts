import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { RouterOutlet } from '@angular/router';
import { EndReached } from '../common/end-reached';
import { injectIntegration } from '../common/inject-integration';
import { makeOrderListController } from './controller';
import { ORDER_LIST } from './order-list';
import { presentOrderList } from './presenter';

@Component({
  imports: [
    EndReached,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatTableModule,
    RouterOutlet,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './order-list-page.html',
  styleUrl: './order-list-page.css',
})
export class OrderListPage {
  readonly #orderList = inject(ORDER_LIST);

  protected readonly orderOpen = signal(false);
  protected readonly columns = ['userName', 'createdDate', 'sum', 'paymentStatus', 'fulfillmentStatus', 'actions'];
  // Rows of unchanged orders keep their view model, so the table keeps their elements too
  protected readonly trackById = (_index: number, order: OrderListItemViewModel) => order.id;

  protected readonly integration = injectIntegration(() => {
    const orderList = this.#orderList;
    return {
      controller: makeOrderListController(orderList),
      presentation: orderList.presentation,
      present: presentOrderList,
      initialize: orderList.renderOnce,
      dispose: orderList.dispose,
    };
  });
}

export interface OrderListViewModel {
  displayed: number;
  total: number;
  currentPage: number;
  totalPages: number;
  loading: boolean;
  refreshing: boolean;
  canLoadMore: boolean;
  isLoadingMore: boolean;
  error?: { message: string; code?: string };
  list: OrderListItemViewModel[];
}

export interface OrderListItemViewModel {
  id: string;
  userName: string;
  userInitial: string;
  createdDate: string;
  sum: string;
  paymentStatus: string;
  paymentTone: 'success' | 'pending';
  fulfillmentStatus: string;
  fulfillmentTone: 'success' | 'pending';
  updating: boolean;
}
