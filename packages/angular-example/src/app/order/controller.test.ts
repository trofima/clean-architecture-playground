import { assert, vi } from 'vitest';
import { makeOrderController } from './controller';

suite('order controller', () => {
  test('change a field of the order', () => {
    const { order, controller } = setUp();

    controller.change('shippingAddress', 'Another address');

    assert.deepEqual(order.changeField.mock.calls, [['shippingAddress', 'Another address']]);
  });

  test('save the order when its form is submitted, instead of posting it', async () => {
    const { order, controller } = setUp();
    const event = new SubmitEvent('submit', { cancelable: true });

    await controller.submit(event);

    assert.deepEqual(order.save.mock.calls, [[]]);
    assert.isTrue(event.defaultPrevented);
  });

  test('close the order', async () => {
    const { order, controller } = setUp();

    await controller.close();

    assert.deepEqual(order.close.mock.calls, [[]]);
  });

  test('close the order on Escape without modifiers, preventing the default action', async () => {
    const { order, controller } = setUp();
    const escape = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });
    const modifiedEscape = new KeyboardEvent('keydown', { key: 'Escape', ctrlKey: true, cancelable: true });
    const enter = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });

    await controller.keydown(modifiedEscape);
    await controller.keydown(enter);
    assert.deepEqual(order.close.mock.calls, []);
    assert.isFalse(modifiedEscape.defaultPrevented);
    assert.isFalse(enter.defaultPrevented);

    await controller.keydown(escape);
    assert.deepEqual(order.close.mock.calls, [[]]);
    assert.isTrue(escape.defaultPrevented);
  });

  test('confirm closing the order, answering whether it may be closed', async () => {
    const { order, controller } = setUp();
    order.confirmClose.mockResolvedValueOnce(false);

    assert.isFalse(await controller.confirmClose());
  });
});

const setUp = () => {
  const order = {
    changeField: vi.fn((_name: string, _value: string) => {}),
    close: vi.fn(async () => {}),
    confirmClose: vi.fn(async () => true),
    save: vi.fn(async () => {}),
  };

  return { order, controller: makeOrderController(order) };
};
