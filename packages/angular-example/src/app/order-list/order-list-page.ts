import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { injectIntegration } from '../common/inject-integration';
import { ORDER_MANAGEMENT } from '../dependencies/order-management';
import { makeOrderListController } from './controller';
import { presentOrderList } from './presenter';
import { OrderListItem, OrderListItemViewModel } from './order-list-item';

@Component({
  selector: 'app-order-list-page',
  imports: [OrderListItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './order-list-page.html',
  styleUrl: './order-list-page.css',
})
export class OrderListPage {
  readonly #orderManagement = inject(ORDER_MANAGEMENT);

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
  placeholders: string[];
  error?: { message: string; code?: string };
  list: OrderListItemViewModel[];
}
