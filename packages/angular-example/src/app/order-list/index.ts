import { ChangeDetectionStrategy, Component, Inject } from '@angular/core';
import { Observable } from 'rxjs';
import { useIntegration } from '../common/integration';
import { ORDER_MANAGEMENT, OrderManagementInstance } from '../dependencies/order-management';
import { presentOrderList } from './presenter';
import { OrderListItemViewModel } from './order-list-item.component';

export interface OrderListViewModel {
  displayed: number;
  total: number;
  currentPage: number;
  totalPages: number;
  loading: boolean;
  isSkeleton: boolean;
  canLoadMore: boolean;
  isLoadingMore: boolean;
  error?: { message: string; code?: string };
  list: OrderListItemViewModel[];
}

export interface OrderListController {
  initialize(): Promise<void>;
  refresh(): Promise<void>;
  loadMore(): Promise<void>;
  remove(id: string): Promise<void>;
  open(id: string): Promise<void>;
}

@Component({
  selector: 'app-order-list-page',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './view.html',
  styleUrl: './view.css',
})
export class OrderListPage {
  readonly viewModel$: Observable<OrderListViewModel>;
  readonly controller: OrderListController;

  constructor(@Inject(ORDER_MANAGEMENT) orderManagement: OrderManagementInstance) {
    const makeOrderListIntegration = () => {
      const orderList = orderManagement.makeOrderList();

      const controller: OrderListController = {
        initialize: () => orderList.render({pageSize: 10}),
        refresh: () => orderList.update({refresh: true}),
        loadMore: () => orderList.update(),
        remove: (id: string) => orderList.removeOrder(id),
        open: (id: string) => orderList.openOrder(id),
      };

      return {
        controller,
        presentation: orderList.presentation,
        present: presentOrderList,
        dispose: () => orderList.dispose(),
      };
    };

    const { viewModel$, controller } = useIntegration(makeOrderListIntegration);
    this.viewModel$ = viewModel$;
    this.controller = controller;
  }
}
