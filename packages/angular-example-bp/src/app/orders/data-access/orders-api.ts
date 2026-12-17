import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, of, switchMap } from 'rxjs';
import * as z from 'zod/mini';
import type { ApiError, Order, OrderDto, OrderSummary, Page, User } from './order';
import { orderDtoSchema, orderPageSchema, userSchema, usersSchema } from './order-schemas';

@Injectable({ providedIn: 'root' })
export class OrdersApi {
  readonly #http = inject(HttpClient);

  /** A page of orders, each with the name of its user. */
  listOrders({ offset, limit }: { offset: number; limit: number }): Observable<Page<OrderSummary>> {
    return this.#http.get<unknown>('/api/orders', { params: { offset, limit } }).pipe(
      map(parse(orderPageSchema, 'order page')),
      switchMap((page) => {
        if (!page.list.length) return of({ total: page.total, list: [] });
        const userIds = [...new Set(page.list.map(({ user }) => user))];
        return this.#getUsers(userIds).pipe(
          map((users) => ({ total: page.total, list: page.list.map((order) => toSummary(order, users)) })),
        );
      }),
    );
  }

  getOrder(id: string): Observable<Order> {
    return this.#http.get<unknown>(`/api/orders/${encodeURIComponent(id)}`).pipe(
      map(parse(orderDtoSchema, 'order')),
      switchMap((order) =>
        this.#http.get<unknown>(`/api/users/${encodeURIComponent(order.user)}`).pipe(
          map(parse(userSchema, 'user')),
          map((user) => ({ ...order, user })),
        ),
      ),
    );
  }

  /** Saves the order and answers with it as saved, its updated date included. */
  saveOrder({ user, ...order }: Order): Observable<Order> {
    return this.#http.put<unknown>(`/api/orders/${encodeURIComponent(order.id)}`, { ...order, user: user.id }).pipe(
      map(parse(orderDtoSchema, 'order')),
      map((saved) => ({ ...saved, user })),
    );
  }

  removeOrder(id: string): Observable<void> {
    return this.#http.delete<void>(`/api/orders/${encodeURIComponent(id)}`);
  }

  #getUsers(ids: string[]): Observable<User[]> {
    return this.#http.get<unknown>('/api/users', { params: { ids: ids.join(',') } }).pipe(map(parse(usersSchema, 'users')));
  }
}

/** The API answered with something the app cannot show. */
export class InvalidResponseError extends Error {
  readonly code = 'invalid-response';
}

/** Checks a response body against what the API must answer with. */
const parse =
  <T>(schema: z.ZodMiniType<T>, name: string) =>
  (body: unknown): T => {
    const result = z.safeParse(schema, body);
    if (result.success) return result.data;
    const fields = [...new Set(result.error.issues.map(({ path }) => path.join('.') || '(root)'))];
    throw new InvalidResponseError(`Invalid ${name}: has invalid fields: ${fields.join(', ')}`);
  };

/** What went wrong, as the API describes it in its error body, or as the failure itself does. */
export const toApiError = (error: unknown): ApiError => {
  if (error instanceof InvalidResponseError) return { message: error.message, code: error.code };
  if (error instanceof HttpErrorResponse) {
    const body = error.error as Partial<ApiError> | null;
    return body?.message ? { message: body.message, code: body.code } : { message: error.message };
  }
  return { message: error instanceof Error ? error.message : String(error) };
};

const toSummary = ({ id, createdDate, sum, paymentStatus, fulfillmentStatus, user }: OrderDto, users: User[]) => ({
  id,
  createdDate,
  sum,
  paymentStatus,
  fulfillmentStatus,
  userName: users.find(({ id: userId }) => userId === user)?.name,
});
