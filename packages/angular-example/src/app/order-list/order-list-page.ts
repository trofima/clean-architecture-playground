import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { MatToolbarModule } from '@angular/material/toolbar';
import { injectIntegration } from '../common/inject-integration';
import { ORDER_MANAGEMENT } from '../dependencies/order-management';
import { makeOrderListController } from './controller';
import { presentOrderList } from './presenter';

@Component({
  selector: 'app-order-list-page',
  imports: [
    MatButtonModule,
    MatCardModule,
    MatChipsModule,
    MatIconModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatTableModule,
    MatToolbarModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './order-list-page.html',
  styleUrl: './order-list-page.css',
})
export class OrderListPage {
  readonly #orderManagement = inject(ORDER_MANAGEMENT);

  protected readonly columns = ['userName', 'createdDate', 'sum', 'paymentStatus', 'fulfillmentStatus', 'actions'];
  // Rows of unchanged orders keep their view model, so the table keeps their elements too
  protected readonly trackById = (_index: number, order: OrderListItemViewModel) => order.id;

  protected readonly integration = injectIntegration(() => {
    const orderList = this.#orderManagement.makeOrderList();
    return {
      controller: makeOrderListController(orderList),
      presentation: orderList.presentation,
      present: presentOrderList,
      initialize: () => orderList.render({ pageSize: 10 }),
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
  canLoadMore: boolean;
  isLoadingMore: boolean;
  error?: { message: string; code?: string };
  list: OrderListItemViewModel[];
}

export interface OrderListItemViewModel {
  id: string;
  userName: string;
  createdDate: string;
  sum: string;
  paymentStatus: string;
  paymentTone: 'success' | 'pending';
  fulfillmentStatus: string;
  fulfillmentTone: 'success' | 'pending';
  updating: boolean;
}
