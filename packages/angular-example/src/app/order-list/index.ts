import { Atom } from '@borshch/utilities';
import { Component } from '@angular/core';
import { RenderOrderList, UpdateOrderList, OpenOrder, RemoveOrderFromList } from '@clean-architecture-playground/core';
import { dataStore, notifier } from '@clean-architecture-playground/core/dummy-dependencies';
import { AngularNavigator } from '../dependencies/navigator';
import {presentOrderList} from './presenter';
import {OrderListFacade} from '@clean-architecture-playground/core';

@Component({
  selector: 'app-order-list-page',
  standalone: false,
  templateUrl: './view.html',
  styleUrl: './view.css'
})
export class OrderListPage {
  constructor(navigator: AngularNavigator) {
    this.#orderList = OrderListFacade({dataStore, navigator, notifier})
  }

  ngOnInit() {
    this.#unsubscribeFromPresentation = this.#orderList.presentation.subscribe((model: any) => {
      this.viewModel = presentOrderList(model)
    })
    this.controller.initialize()
  }

  ngOnDestroy() {
    this.#unsubscribeFromPresentation()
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
