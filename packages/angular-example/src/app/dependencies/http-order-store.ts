import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import {
  OrderStoreError,
  type OrderPage,
  type OrderQuery,
  type OrderRecord,
  type OrderStore,
  type RequestOptions,
} from '@clean-architecture-playground/core';
import { map } from 'rxjs';
import { BACKEND_URL, send } from './backend';

// Core's order store over the dummy backend's HTTP API. Core checks the records it gets, so they are taken as they come.
@Injectable({
  providedIn: 'root',
})
export class HttpOrderStore implements OrderStore {
  readonly #http = inject(HttpClient);
  readonly #url = `${inject(BACKEND_URL)}/orders`;

  getOrder(id: string, { signal }: RequestOptions = {}) {
    return send(this.#http.get<OrderRecord>(this.#orderUrl(id)), OrderStoreError, signal);
  }

  listOrders({ offset, limit }: OrderQuery, { signal }: RequestOptions = {}) {
    return send(this.#http.get<OrderPage>(this.#url, { params: { offset, limit } }), OrderStoreError, signal);
  }

  saveOrder(order: OrderRecord) {
    return send(this.#http.put<OrderRecord>(this.#orderUrl(order.id), order), OrderStoreError);
  }

  removeOrder(id: string) {
    return send(this.#http.delete(this.#orderUrl(id)).pipe(map(() => undefined)), OrderStoreError);
  }

  #orderUrl(id: string) {
    return `${this.#url}/${encodeURIComponent(id)}`;
  }
}
