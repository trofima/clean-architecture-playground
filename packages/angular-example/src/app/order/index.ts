import { ChangeDetectionStrategy, Component } from '@angular/core'
import { OrderManagement } from '@clean-architecture-playground/core'
import { orderStore, userStore, notifier } from '@clean-architecture-playground/dummy-dependencies'
import { AngularNavigator } from '../dependencies/navigator'
import { presentOrder } from './presenter'
import { Subscription } from 'rxjs'

@Component({
  selector: 'app-order-page',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './view.html',
  styleUrl: './view.css'
})
export class OrderPage {
  constructor(navigator: AngularNavigator) {
    this.#navigator = navigator
    this.#order = OrderManagement({
      orderStore,
      userStore,
      navigator: this.#navigator,
      notifier,
    }).makeOrder()
  }

  viewModel = {
    data: {},
  } as any

  controller = {
    initialize: (id: string) => this.#order.render(id),
    change: (event: Event) => {
      const {target} = event
      const {name, value} = target as HTMLInputElement
      this.#order.changeField(name, value)
    },
    save: () => this.#order.save(),
    close: () => this.#order.close(),
  }

  ngOnInit() {
    this.viewModel = presentOrder(this.#order.presentation.get())
    this.#unsubscribeFromPresentation = this.#order.presentation.subscribe((model: any) => {
      this.viewModel = presentOrder(model)
    })
    this.#queryParamsSubscriber = this.#navigator.currentRoute.queryParams.subscribe(({id}) => {
      this.controller.initialize(id)
    })
  }

  ngOnDestroy() {
    this.#unsubscribeFromPresentation()
    this.#queryParamsSubscriber.unsubscribe()
    this.#order.dispose()
  }

  #order
  #navigator
  #queryParamsSubscriber!: Subscription
  #unsubscribeFromPresentation!: () => void
}
