import { assert, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { ORDER_MANAGEMENT } from '../dependencies/order-management';
import { ORDER_LIST } from './order-list';

suite('order list of the app', () => {
  test('render a page of 10 orders on the first call only', async () => {
    const { orderList } = setUp();
    const appOrderList = TestBed.inject(ORDER_LIST);

    const first = appOrderList.renderOnce();
    const second = appOrderList.renderOnce();
    await first;

    assert.deepEqual(orderList.render.mock.calls, [[{ pageSize: 10 }]]);
    assert.strictEqual(second, first);
  });

  test('keep the list, when a page disposes it', () => {
    const { orderList } = setUp();

    TestBed.inject(ORDER_LIST).dispose();

    assert.strictEqual(orderList.dispose.mock.calls.length, 0);
  });

  test('dispose the list with the app', () => {
    const { orderList } = setUp();
    TestBed.inject(ORDER_LIST);

    TestBed.resetTestingModule();

    assert.strictEqual(orderList.dispose.mock.calls.length, 1);
  });
});

const setUp = () => {
  const orderList = { render: vi.fn(async (_options?: { pageSize?: number }) => {}), dispose: vi.fn() };
  TestBed.configureTestingModule({
    providers: [{ provide: ORDER_MANAGEMENT, useValue: { makeOrderList: () => orderList } }],
  });
  return { orderList };
};
