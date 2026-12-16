import { ChangeDetectionStrategy, Component } from '@angular/core';
import { OrderManagement } from '@clean-architecture-playground/core';
import { orderStore, userStore, notifier } from '@clean-architecture-playground/dummy-dependencies';
import { AngularNavigator } from '../dependencies/navigator';
import { presentOrderList } from './presenter';

@Component({
  selector: 'app-order-list-page',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './view.html',
  styleUrl: './view.css'
})
export class OrderListPage {
  constructor(navigator: AngularNavigator) {
    this.#orderList = OrderManagement({orderStore, userStore, navigator, notifier}).makeOrderList()
  }

  ngOnInit() {
    this.viewModel = presentOrderList(this.#orderList.presentation.get())
    this.#unsubscribeFromPresentation = this.#orderList.presentation.subscribe((model: any) => {
      this.viewModel = presentOrderList(model)
    })
    this.controller.initialize()
  }

  ngOnDestroy() {
    this.#unsubscribeFromPresentation()
    this.#orderList.dispose()
  }

  viewModel = {} as any
  #orderList

  controller = {
    initialize: () => this.#orderList.render(),
    openOrder: (id: string) => this.#orderList.openOrder(id),
    refresh: () => this.#orderList.update({ refresh: true }),
    loadMore: () => this.#orderList.update(),
    deleteOrder: (event: MouseEvent, orderId: string) => {
      event.stopPropagation()
      this.#orderList.removeOrder(orderId)
    },
  }
  
  #unsubscribeFromPresentation: any
}
