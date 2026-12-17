import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import type { OrderDto, User } from './order';
import { InvalidResponseError, OrdersApi, toApiError } from './orders-api';

describe('OrdersApi', () => {
  let api: OrdersApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(OrdersApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists a page of orders with the names of their users, asking for each user once', async () => {
    const page = firstValueFrom(api.listOrders({ offset: 20, limit: 3 }));

    http
      .expectOne('/api/orders?offset=20&limit=3')
      .flush({ total: 30, list: [makeOrderDto({ id: '1', user: 'u1' }), makeOrderDto({ id: '2', user: 'u2' }), makeOrderDto({ id: '3', user: 'u1' })] });
    http.expectOne('/api/users?ids=u1,u2').flush([makeUser({ id: 'u1', name: 'One' }), makeUser({ id: 'u2', name: 'Two' })]);

    expect(await page).toEqual({
      total: 30,
      list: [
        { id: '1', createdDate: '2024-01-01T10:30:00.000Z', sum: 12.5, paymentStatus: 'paid', fulfillmentStatus: 'pending', userName: 'One' },
        { id: '2', createdDate: '2024-01-01T10:30:00.000Z', sum: 12.5, paymentStatus: 'paid', fulfillmentStatus: 'pending', userName: 'Two' },
        { id: '3', createdDate: '2024-01-01T10:30:00.000Z', sum: 12.5, paymentStatus: 'paid', fulfillmentStatus: 'pending', userName: 'One' },
      ],
    });
  });

  it('lists orders of unknown users without their names', async () => {
    const page = firstValueFrom(api.listOrders({ offset: 0, limit: 1 }));

    http.expectOne('/api/orders?offset=0&limit=1').flush({ total: 1, list: [makeOrderDto({ user: 'gone' })] });
    http.expectOne('/api/users?ids=gone').flush([]);

    expect((await page).list[0].userName).toBeUndefined();
  });

  it('does not ask for users of an empty page', async () => {
    const page = firstValueFrom(api.listOrders({ offset: 10, limit: 10 }));

    http.expectOne('/api/orders?offset=10&limit=10').flush({ total: 10, list: [] });

    expect(await page).toEqual({ total: 10, list: [] });
  });

  it('stops asking for the users of a page, when listing is cancelled meanwhile', () => {
    const listing = api.listOrders({ offset: 0, limit: 1 }).subscribe();
    http.expectOne('/api/orders?offset=0&limit=1').flush({ total: 1, list: [makeOrderDto({ user: 'u1' })] });
    const users = http.expectOne('/api/users?ids=u1');

    listing.unsubscribe();

    expect(users.cancelled).toBe(true);
  });

  it('gets an order with its user', async () => {
    const order = firstValueFrom(api.getOrder('7'));

    http.expectOne('/api/orders/7').flush(makeOrderDto({ id: '7', user: 'u1' }));
    http.expectOne('/api/users/u1').flush(makeUser({ id: 'u1' }));

    expect(await order).toEqual({ ...makeOrderDto({ id: '7' }), user: makeUser({ id: 'u1' }) });
  });

  it('saves an order referencing its user by id, and answers with the saved order and its user', async () => {
    const user = makeUser({ id: 'u1' });
    const { user: _, ...order } = makeOrderDto({ id: '7', shippingAddress: 'New address' });

    const saved = firstValueFrom(api.saveOrder({ ...order, user }));

    const request = http.expectOne({ method: 'PUT', url: '/api/orders/7' });
    expect(request.request.body).toEqual({ ...order, user: 'u1' });
    request.flush({ ...order, user: 'u1', updatedDate: '2025-05-05T05:05:05.000Z' });
    expect(await saved).toEqual({ ...order, user, updatedDate: '2025-05-05T05:05:05.000Z' });
  });

  it('removes an order', async () => {
    const removed = firstValueFrom(api.removeOrder('7'), { defaultValue: undefined });

    http.expectOne({ method: 'DELETE', url: '/api/orders/7' }).flush(null, { status: 204, statusText: 'No Content' });

    await expect(removed).resolves.toBeNull();
  });

  describe('invalid responses', () => {
    const invalid = (message: string) => new InvalidResponseError(message);

    it('rejects a page with invalid fields, naming them', async () => {
      const page = firstValueFrom(api.listOrders({ offset: 0, limit: 2 }));

      http.expectOne('/api/orders?offset=0&limit=2').flush({
        total: 1.5,
        list: [makeOrderDto(), { ...makeOrderDto(), sum: -1, paymentStatus: 'refunded', createdDate: 'yesterday' }],
      });

      await expect(page).rejects.toEqual(
        invalid('Invalid order page: has invalid fields: total, list.1.createdDate, list.1.sum, list.1.paymentStatus'),
      );
    });

    it('rejects a page listing more orders than its total', async () => {
      const page = firstValueFrom(api.listOrders({ offset: 0, limit: 2 }));

      http.expectOne('/api/orders?offset=0&limit=2').flush({ total: 1, list: [makeOrderDto(), makeOrderDto()] });

      await expect(page).rejects.toEqual(invalid('Invalid order page: has invalid fields: total'));
    });

    it('rejects users of a page, which are not a list of users', async () => {
      const page = firstValueFrom(api.listOrders({ offset: 0, limit: 1 }));

      http.expectOne('/api/orders?offset=0&limit=1').flush({ total: 1, list: [makeOrderDto()] });
      http.expectOne('/api/users?ids=u1').flush([{ id: 'u1', name: 7 }]);

      await expect(page).rejects.toEqual(invalid('Invalid users: has invalid fields: 0.name, 0.billingAddress'));
    });

    it('rejects an order or its user with invalid fields', async () => {
      const order = firstValueFrom(api.getOrder('7'));
      http.expectOne('/api/orders/7').flush({ ...makeOrderDto(), fulfillmentStatus: 'lost' });
      await expect(order).rejects.toEqual(invalid('Invalid order: has invalid fields: fulfillmentStatus'));

      const orderOfUnknownUser = firstValueFrom(api.getOrder('7'));
      http.expectOne('/api/orders/7').flush(makeOrderDto());
      http.expectOne('/api/users/u1').flush(null);
      await expect(orderOfUnknownUser).rejects.toEqual(invalid('Invalid user: has invalid fields: (root)'));
    });

    it('rejects a saved order with invalid fields', async () => {
      const { user: _, ...order } = makeOrderDto();
      const saved = firstValueFrom(api.saveOrder({ ...order, user: makeUser() }));

      http.expectOne({ method: 'PUT', url: '/api/orders/1' }).flush({ ...order, updatedDate: undefined, user: 'u1' });

      await expect(saved).rejects.toEqual(invalid('Invalid order: has invalid fields: updatedDate'));
    });

    it('keeps only the known fields of an order', async () => {
      const order = firstValueFrom(api.getOrder('7'));

      http.expectOne('/api/orders/7').flush({ ...makeOrderDto(), internalNote: 'secret' });
      http.expectOne('/api/users/u1').flush({ ...makeUser(), password: 'secret' });

      expect(await order).toEqual({ ...makeOrderDto(), user: makeUser() });
    });
  });

  describe('toApiError', () => {
    it('takes the message and the code of an invalid response', () => {
      expect(toApiError(new InvalidResponseError('Invalid order: has invalid fields: sum'))).toEqual({
        message: 'Invalid order: has invalid fields: sum',
        code: 'invalid-response',
      });
    });

    it('takes the message and the code from the error body', () => {
      const error = new HttpErrorResponse({ status: 404, error: { message: 'Order "1" not found', code: 'not-found' } });

      expect(toApiError(error)).toEqual({ message: 'Order "1" not found', code: 'not-found' });
    });

    it('takes the message of the failure when the body has none', () => {
      const error = new HttpErrorResponse({ status: 0, statusText: 'Unknown Error', url: '/api/orders' });

      expect(toApiError(error)).toEqual({ message: error.message });
    });

    it('takes the message of any other error', () => {
      expect(toApiError(new Error('Boom'))).toEqual({ message: 'Boom' });
      expect(toApiError('Boom')).toEqual({ message: 'Boom' });
    });
  });
});

const makeOrderDto = (overrides: Partial<OrderDto> = {}): OrderDto => ({
  id: '1',
  createdDate: '2024-01-01T10:30:00.000Z',
  updatedDate: '2024-01-02T10:30:00.000Z',
  user: 'u1',
  sum: 12.5,
  paymentStatus: 'paid',
  fulfillmentStatus: 'pending',
  shippingAddress: 'Shipping address',
  ...overrides,
});

const makeUser = (overrides: Partial<User> = {}): User => ({
  id: 'u1',
  name: 'User Name',
  billingAddress: 'Billing address',
  ...overrides,
});
