import { expect, vi } from 'vitest';
import { makeOrderListController } from './controller';

suite('order list controller', () => {
  test('refresh the order list', async () => {
    const { orderList, controller } = setUp();

    await controller.refresh();

    expect(orderList.update).toHaveBeenCalledExactlyOnceWith({ refresh: true });
  });

  test('load the next page of the order list', async () => {
    const { orderList, controller } = setUp();

    await controller.loadMore();

    expect(orderList.update).toHaveBeenCalledExactlyOnceWith();
  });

  test('open the order of the row the event came from, without the default action', () => {
    const { orderList, controller } = setUp();
    const row = makeRow('order-5');
    row.addEventListener('keydown', (event) => controller.open(event));
    const event = new KeyboardEvent('keydown', { key: ' ', cancelable: true });

    row.dispatchEvent(event);

    expect(orderList.openOrder).toHaveBeenCalledExactlyOnceWith('order-5');
    expect(event.defaultPrevented).toBe(true);
  });

  test('pressing Enter on Delete neither opens the order nor cancels the button’s default action', () => {
    const { orderList, controller } = setUp();
    const row = makeRow('order-5');
    const deleteButton = row.appendChild(makeButton('order-5'));
    row.addEventListener('keydown', (event) => controller.open(event));
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });

    deleteButton.dispatchEvent(enter);

    expect(enter.defaultPrevented).toBe(false);
    expect(orderList.openOrder).not.toHaveBeenCalled();
  });

  test('clicking Delete requests removal of the selected order without opening it', () => {
    const { orderList, controller } = setUp();
    const row = makeRow('order-5');
    const button = row.appendChild(makeButton('order-5'));
    row.addEventListener('click', (event) => controller.open(event));
    button.addEventListener('click', (event) => controller.remove(event));

    button.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(orderList.removeOrder).toHaveBeenCalledExactlyOnceWith('order-5');
    expect(orderList.openOrder, 'the click does not reach the row').not.toHaveBeenCalled();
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
