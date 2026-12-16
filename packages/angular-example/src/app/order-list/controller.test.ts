import { assert, vi } from 'vitest';
import { makeOrderListController } from './controller';

suite('order list controller', () => {
  test('refresh the order list', async () => {
    const { orderList, controller } = setUp();

    await controller.refresh();

    assert.deepEqual(orderList.update.mock.calls, [[{ refresh: true }]]);
  });

  test('load the next page of the order list', async () => {
    const { orderList, controller } = setUp();

    await controller.loadMore();

    assert.deepEqual(orderList.update.mock.calls, [[]]);
  });

  test('open the order of the row the event came from, without the default action', () => {
    const { orderList, controller } = setUp();
    const row = makeRow('order-5');
    row.addEventListener('keydown', (event) => controller.open(event));
    const event = new KeyboardEvent('keydown', { key: ' ', cancelable: true });

    row.dispatchEvent(event);

    assert.deepEqual(orderList.openOrder.mock.calls, [['order-5']]);
    assert.isTrue(event.defaultPrevented);
  });

  test('remove the order of the button the click came from, without opening its row', () => {
    const { orderList, controller } = setUp();
    const row = makeRow('order-5');
    const button = row.appendChild(makeButton('order-5'));
    row.addEventListener('click', (event) => controller.open(event));
    button.addEventListener('click', (event) => controller.remove(event));

    button.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    assert.deepEqual(orderList.removeOrder.mock.calls, [['order-5']]);
    assert.deepEqual(orderList.openOrder.mock.calls, [], 'the click does not reach the row');
  });
});

const setUp = () => {
  const orderList = {
    update: vi.fn(async (_options?: { refresh?: boolean }) => {}),
    removeOrder: vi.fn(async (_id: string) => {}),
    openOrder: vi.fn(async (_id: string) => {}),
  };

  return { orderList, controller: makeOrderListController(orderList) };
};

const makeRow = (orderId: string) => {
  const row = document.createElement('li');
  row.dataset['orderId'] = orderId;
  return row;
};

const makeButton = (orderId: string) => {
  const button = document.createElement('button');
  button.dataset['orderId'] = orderId;
  return button;
};
