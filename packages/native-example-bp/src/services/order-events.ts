import type {OrderRecord} from '../api/types.js'

export class OrderSavedEvent extends Event {
  static readonly type = 'order-saved'
  readonly order: OrderRecord

  constructor(order: OrderRecord) {
    super(OrderSavedEvent.type)
    this.order = order
  }
}

// App-wide order events: pages that show orders stay in sync with orders saved elsewhere
export class OrderEvents extends EventTarget {
  orderSaved(order: OrderRecord) {
    this.dispatchEvent(new OrderSavedEvent(order))
  }

  onOrderSaved(listener: (event: OrderSavedEvent) => void): () => void {
    const handle = (event: Event) => listener(event as OrderSavedEvent)
    this.addEventListener(OrderSavedEvent.type, handle)
    return () => this.removeEventListener(OrderSavedEvent.type, handle)
  }
}
