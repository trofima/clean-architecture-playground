import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatDialogHarness } from '@angular/material/dialog/testing';
import { MatProgressBarHarness } from '@angular/material/progress-bar/testing';
import { MatProgressSpinnerHarness } from '@angular/material/progress-spinner/testing';
import { MatSnackBarHarness } from '@angular/material/snack-bar/testing';
import { MatTableHarness } from '@angular/material/table/testing';
import { Subject, of, throwError } from 'rxjs';
import { AppNavigator } from '../../shared/app-navigator';
import type { OrderSummary, Page } from '../data-access/order';
import { OrdersApi } from '../data-access/orders-api';
import { makeOrderSummary, makePage } from '../testing/fixtures';
import { OrderList } from './order-list';

describe('OrderList', () => {
  // jsdom lays nothing out: the page is made up of content that reaches past the window until scrolled to its end
  const page = { atEnd: false };

  beforeEach(() => {
    page.atEnd = false;
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(1000);
    vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(() =>
      page.atEnd ? window.innerHeight : window.innerHeight + 1000,
    );
    vi.stubGlobal(
      'ResizeObserver',
      vi.fn(function () {
        return { observe: vi.fn(), disconnect: vi.fn() };
      }),
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const setUp = async (firstPage: Page<OrderSummary> | Subject<Page<OrderSummary>> = makePage(['1', '2'], 12)) => {
    const api = {
      listOrders: vi.fn((_query: { offset: number; limit: number }) => of(makePage([]))),
      removeOrder: vi.fn((_id: string) => of(undefined as void)),
    };
    api.listOrders.mockReturnValueOnce(firstPage instanceof Subject ? firstPage : of(firstPage));
    const navigator = { openOrder: vi.fn(async (_id: string) => undefined) };
    TestBed.configureTestingModule({
      providers: [
        { provide: OrdersApi, useValue: api },
        { provide: AppNavigator, useValue: navigator },
      ],
    });

    const fixture = TestBed.createComponent(OrderList);
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const overlays = TestbedHarnessEnvironment.documentRootLoader(fixture);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const scroll = ({ toEnd }: { toEnd: boolean }) => {
      page.atEnd = toEnd;
      window.dispatchEvent(new Event('scroll'));
    };

    return {
      api,
      navigator,
      loader,
      overlays,
      fixture,
      table: () => loader.getHarness(MatTableHarness),
      rows: async () => (await loader.getHarness(MatTableHarness)).getRows(),
      button: (text: string | RegExp) => loader.getHarness(MatButtonHarness.with({ text })),
      hasButton: (text: string | RegExp) => loader.hasHarness(MatButtonHarness.with({ text })),
      footer: () => textOf(element.querySelector('footer')!),
      avatars: () => Array.from(element.querySelectorAll('.avatar'), (avatar) => avatar.getAttribute('data-initial')),
      text: () => element.textContent ?? '',
      scrollToEnd: async () => {
        scroll({ toEnd: false });
        scroll({ toEnd: true });
        await fixture.whenStable();
      },
    };
  };

  it('shows the orders of the first page', async () => {
    const page = {
      total: 12,
      list: [
        makeOrderSummary({ id: '1', userName: 'evan Gutmann', createdDate: '2023-11-12T08:12:01.010Z', sum: 1234.5 }),
        makeOrderSummary({ id: '2', userName: undefined, paymentStatus: 'paid', fulfillmentStatus: 'fulfilled', sum: 1.125 }),
      ],
    };
    const { table, footer, avatars } = await setUp(page);

    expect(await (await table()).getCellTextByIndex()).toEqual([
      ['evan Gutmann', '2023-11-12, 08:12', '$1,234.50', 'unpaid', 'pending', 'delete'],
      ['', '2023-11-12, 08:12', '$1.13', 'paid', 'fulfilled', 'delete'],
    ]);
    expect(avatars()).toEqual(['E', null]);
    expect(footer()).toBe('Page 1/2 2 of 12');
  });

  it('shows the loading of the first page', async () => {
    const firstPage = new Subject<Page<OrderSummary>>();
    const { loader, button, fixture } = await setUp(firstPage);

    expect(await loader.hasHarness(MatProgressBarHarness)).toBe(true);
    expect(await (await button(/Refreshing/)).isDisabled()).toBe(true);
    expect((fixture.nativeElement as HTMLElement).querySelector('[role=status]')).toBeNull();

    firstPage.next(makePage(['1']));
    expect(await loader.hasHarness(MatProgressBarHarness)).toBe(false);
    expect(await (await button(/Refresh/)).isDisabled()).toBe(false);
  });

  it('shows why the first page failed to load', async () => {
    const firstPage = new Subject<Page<OrderSummary>>();
    const { loader, text } = await setUp(firstPage);

    firstPage.error(new Error('Network error'));

    expect(await loader.hasHarness(MatTableHarness)).toBe(false);
    expect(text()).toContain('Failed to load orders: Network error');
  });

  it('loads more orders, when the end of the page is reached', async () => {
    const { api, button, rows, footer, hasButton, scrollToEnd } = await setUp(makePage(['1', '2'], 3));
    const nextPage = new Subject<Page<OrderSummary>>();
    api.listOrders.mockReturnValueOnce(nextPage);

    await scrollToEnd();
    expect(footer()).toContain('Loading more...');
    expect(await hasButton(/Refreshing/)).toBe(false);
    expect(await (await button(/Refresh/)).isDisabled()).toBe(true);

    nextPage.next(makePage(['3'], 3));
    expect(api.listOrders).toHaveBeenLastCalledWith({ offset: 2, limit: 10 });
    expect(await rows()).toHaveLength(3);
    expect(footer()).toBe('Page 1/1 3 of 3');
  });

  it('does not load more, when every order is listed', async () => {
    const { api, scrollToEnd } = await setUp(makePage(['1', '2'], 2));

    await scrollToEnd();

    expect(api.listOrders).toHaveBeenCalledTimes(1);
  });

  it('refreshes the listed orders', async () => {
    const { api, button, table } = await setUp(makePage(['1', '2']));
    api.listOrders.mockReturnValueOnce(of({ total: 1, list: [makeOrderSummary({ id: '2', userName: 'Refreshed' })] }));

    await (await button(/Refresh/)).click();

    expect(api.listOrders).toHaveBeenLastCalledWith({ offset: 0, limit: 10 });
    expect((await (await table()).getCellTextByColumnName())['userName'].text).toEqual(['Refreshed']);
  });

  it('notifies when more orders failed to load, keeping the listed ones', async () => {
    const { api, rows, overlays, scrollToEnd } = await setUp(makePage(['1'], 2));
    api.listOrders.mockReturnValueOnce(throwError(() => new Error('Network error')));

    await scrollToEnd();

    expect(await (await overlays.getHarness(MatSnackBarHarness)).getMessage()).toBe('Network error');
    expect(await rows()).toHaveLength(1);
  });

  it('opens an order by clicking its row', async () => {
    const { rows, navigator } = await setUp(makePage(['1', '2']));

    await (await (await rows())[1].host()).click();

    expect(navigator.openOrder).toHaveBeenCalledWith('2');
  });

  it('opens an order from the keyboard', async () => {
    const { rows, navigator } = await setUp(makePage(['1', '2']));
    const [first, second] = await Promise.all((await rows()).map((row) => row.host()));

    await first.sendKeys(TestKey.ENTER);
    await second.sendKeys(' ');

    expect(navigator.openOrder.mock.calls).toEqual([['1'], ['2']]);
  });

  describe('removing', () => {
    const clickDelete = async (context: Awaited<ReturnType<typeof setUp>>, row = 0) => {
      const [cell] = await (await context.rows())[row].getCells({ columnName: 'actions' });
      await (await cell.getHarness(MatButtonHarness.with({ selector: '[aria-label="Delete order"]' }))).click();
      return context.overlays.getHarness(MatDialogHarness);
    };

    it('asks to confirm before removing an order, without opening it', async () => {
      const context = await setUp(makePage(['1', '2']));

      const dialog = await clickDelete(context);

      expect(await dialog.getContentText()).toBe('Are you sure you want to remove this order?');
      expect(context.navigator.openOrder).not.toHaveBeenCalled();
    });

    it('removes the order once confirmed, showing it is being removed meanwhile', async () => {
      const context = await setUp(makePage(['1', '2'], 2));
      const removal = new Subject<void>();
      context.api.removeOrder.mockReturnValueOnce(removal);

      const dialog = await clickDelete(context, 1);
      await (await dialog.getHarness(MatButtonHarness.with({ text: 'Remove' }))).click();

      expect(context.api.removeOrder).toHaveBeenCalledWith('2');
      expect(await context.loader.hasHarness(MatProgressSpinnerHarness)).toBe(true);
      await (await (await context.rows())[1].host()).click();
      expect(context.navigator.openOrder).not.toHaveBeenCalled();

      removal.complete();
      expect(await context.rows()).toHaveLength(1);
      expect(context.footer()).toBe('Page 1/1 1 of 1');
    });

    it('keeps the order when not confirmed', async () => {
      const context = await setUp(makePage(['1']));

      const dialog = await clickDelete(context);
      await (await dialog.getHarness(MatButtonHarness.with({ text: 'Cancel' }))).click();

      expect(context.api.removeOrder).not.toHaveBeenCalled();
      expect(await context.rows()).toHaveLength(1);
    });

    it('notifies when the order failed to be removed', async () => {
      const context = await setUp(makePage(['1']));
      context.api.removeOrder.mockReturnValueOnce(throwError(() => new Error('Forbidden')));

      const dialog = await clickDelete(context);
      await (await dialog.getHarness(MatButtonHarness.with({ text: 'Remove' }))).click();

      expect(await (await context.overlays.getHarness(MatSnackBarHarness)).getMessage()).toBe('Forbidden');
      expect(await context.rows()).toHaveLength(1);
    });
  });
});

/** The text of the element as read: the texts of its parts, apart. */
const textOf = (element: Element) => {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const texts: string[] = [];
  while (walker.nextNode()) texts.push(walker.currentNode.textContent!.trim());
  return texts.filter(Boolean).join(' ');
};
