import { assert, vi } from 'vitest';
import type { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { confirmCloseGuard } from './confirm-close.guard';

suite('confirm close guard', () => {
  test('let the order be left only when its page confirms closing it', async () => {
    const page = { confirmClose: vi.fn(async () => false) };

    assert.isFalse(await leave(page));

    page.confirmClose.mockResolvedValueOnce(true);
    assert.isTrue(await leave(page));
  });
});

const leave = (page: { confirmClose(): Promise<boolean> }) =>
  confirmCloseGuard(page, {} as ActivatedRouteSnapshot, {} as RouterStateSnapshot, {} as RouterStateSnapshot);
