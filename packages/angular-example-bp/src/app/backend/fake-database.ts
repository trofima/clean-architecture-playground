import { Injectable } from '@angular/core';
import { dummyData } from '@clean-architecture-playground/dummy-dependencies/data';
import type { OrderDto, Page, User } from '../orders/data-access/order';

/**
 * The data behind the fake backend: the same as the other examples show, copied so it can change.
 * Lives as long as the app, like a server's database would.
 */
@Injectable({ providedIn: 'root' })
export class FakeDatabase {
  #orders: OrderDto[] = dummyData.orders.map((order) => ({ ...order }));
  readonly #users: User[] = dummyData.users.map((user) => ({ ...user }));

  listOrders(offset: number, limit: number): Page<OrderDto> {
    return {
      total: this.#orders.length,
      list: this.#orders.slice(offset, offset + limit).map((order) => ({ ...order })),
    };
  }

  findOrder(id: string): OrderDto | undefined {
    const order = this.#orders.find((item) => item.id === id);
    return order && { ...order };
  }

  saveOrder(order: OrderDto): OrderDto | undefined {
    if (!this.findOrder(order.id)) return undefined;
    const saved = { ...order, updatedDate: new Date().toISOString() };
    this.#orders = this.#orders.map((item) => (item.id === saved.id ? saved : item));
    return { ...saved };
  }

  removeOrder(id: string): boolean {
    const countBefore = this.#orders.length;
    this.#orders = this.#orders.filter((item) => item.id !== id);
    return this.#orders.length < countBefore;
  }

  findUser(id: string): User | undefined {
    const user = this.#users.find((item) => item.id === id);
    return user && { ...user };
  }

  findUsers(ids: string[]): User[] {
    return this.#users.filter(({ id }) => ids.includes(id)).map((user) => ({ ...user }));
  }
}
