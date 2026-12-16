import { HttpClient, HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import type { OrderDto, Page, User } from '../orders/data-access/order';
import { FAKE_BACKEND_LATENCY, fakeBackendInterceptor } from './fake-backend.interceptor';

describe('fakeBackendInterceptor', () => {
  let http: HttpClient;

  const setUp = ({ latency = 0 } = {}) => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([fakeBackendInterceptor])),
        provideHttpClientTesting(),
        { provide: FAKE_BACKEND_LATENCY, useValue: latency },
      ],
    });
    http = TestBed.inject(HttpClient);
  };

  const get = <T>(url: string, params?: Record<string, string | number>) =>
    firstValueFrom(http.get<T>(url, { params }));

  describe('with no latency', () => {
    beforeEach(() => setUp());

    it('lists a page of orders with the total', async () => {
      const page = await get<Page<OrderDto>>('/api/orders', { offset: 10, limit: 5 });

      expect(page.total).toBe(103);
      expect(page.list.map(({ id }) => id)).toEqual(['11', '12', '13', '14', '15']);
    });

    it('answers with an order by id', async () => {
      const order = await get<OrderDto>('/api/orders/1');

      expect(order).toEqual({
        id: '1',
        createdDate: '2023-01-01T00:00:00.000Z',
        updatedDate: '2023-01-02T00:00:00.000Z',
        user: '1',
        sum: 79.19,
        paymentStatus: 'unpaid',
        fulfillmentStatus: 'pending',
        shippingAddress: 'Ukraine, Sevastopol, Kvitucha St, 48',
      });
    });

    it('answers 404 with a message and a code for a missing order', async () => {
      const failure = await get('/api/orders/missing').catch((error: HttpErrorResponse) => error);

      expect(failure).toBeInstanceOf(HttpErrorResponse);
      expect(failure).toMatchObject({
        status: 404,
        error: { message: 'Order "missing" not found', code: 'not-found' },
      });
    });

    it('saves an order with a new updated date and answers with it', async () => {
      const order = await get<OrderDto>('/api/orders/2');

      const saved = await firstValueFrom(
        http.put<OrderDto>('/api/orders/2', { ...order, shippingAddress: 'New address' }),
      );

      expect(saved).toMatchObject({ id: '2', shippingAddress: 'New address' });
      expect(Date.parse(saved.updatedDate)).toBeGreaterThan(Date.parse(order.updatedDate));
      expect(await get<OrderDto>('/api/orders/2')).toEqual(saved);
    });

    it('removes an order', async () => {
      await firstValueFrom(http.delete('/api/orders/3'));

      expect((await get<Page<OrderDto>>('/api/orders', { offset: 0, limit: 200 })).total).toBe(102);
      await expect(get('/api/orders/3')).rejects.toMatchObject({ status: 404 });
      await expect(firstValueFrom(http.delete('/api/orders/3'))).rejects.toMatchObject({ status: 404 });
    });

    it('answers with users by ids and by id', async () => {
      const users = await get<User[]>('/api/users', { ids: '2,3' });
      expect(users.map(({ name }) => name)).toEqual(['Chmykh Zhvykh', 'Chvjak Pjak']);

      expect(await get<User>('/api/users/1')).toMatchObject({ name: 'Punjk Srenjk' });
      await expect(get('/api/users/missing')).rejects.toMatchObject({
        status: 404,
        error: { message: 'User "missing" not found' },
      });
    });

    it('passes requests outside the api on to the real backend', () => {
      void get('/assets/config.json');

      TestBed.inject(HttpTestingController).expectOne('/assets/config.json').flush({});
    });
  });

  describe('with latency', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('answers only once the latency has passed', async () => {
      setUp({ latency: 1000 });
      const answered = vi.fn();

      http.get('/api/orders/1').subscribe(answered);
      await vi.advanceTimersByTimeAsync(999);
      expect(answered).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(1);
      expect(answered).toHaveBeenCalledWith(expect.objectContaining({ id: '1' }));
    });
  });
});
