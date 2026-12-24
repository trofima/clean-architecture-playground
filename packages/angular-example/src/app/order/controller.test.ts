import { expect, vi } from 'vitest';
import { makeOrderController } from './controller';

suite('order controller', () => {
  test('change a field of the order', () => {
    const { order, controller } = setUp();

    controller.change('shippingAddress', 'Another address');

    expect(order.changeField).toHaveBeenCalledExactlyOnceWith('shippingAddress', 'Another address');
  });

  test('save the order when its form is submitted, instead of posting it', async () => {
    const { order, controller } = setUp();
    const event = new SubmitEvent('submit', { cancelable: true });

    await controller.submit(event);

    expect(order.save).toHaveBeenCalledExactlyOnceWith();
    expect(event.defaultPrevented).toBe(true);
  });

  test('close the order', async () => {
    const { order, controller } = setUp();

    await controller.close();

    expect(order.close).toHaveBeenCalledExactlyOnceWith();
  });

  test('close the order on Escape without modifiers, preventing the default action', async () => {
    const { order, controller } = setUp();
    const escape = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });
    const modifiedEscape = new KeyboardEvent('keydown', { key: 'Escape', ctrlKey: true, cancelable: true });
    const enter = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });

    await controller.keydown(modifiedEscape);
    await controller.keydown(enter);
    expect(order.close).not.toHaveBeenCalled();
    expect(modifiedEscape.defaultPrevented).toBe(false);
    expect(enter.defaultPrevented).toBe(false);

    await controller.keydown(escape);
    expect(order.close).toHaveBeenCalledExactlyOnceWith();
    expect(escape.defaultPrevented).toBe(true);
  });

  test('confirm closing the order, answering whether it may be closed', async () => {
    const { order, controller } = setUp();
    order.confirmClose.mockResolvedValueOnce(false);

    expect(await controller.confirmClose()).toBe(false);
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
