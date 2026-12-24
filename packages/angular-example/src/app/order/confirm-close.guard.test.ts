import { expect, vi } from 'vitest';
import type { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { confirmCloseGuard } from './confirm-close.guard';

suite('confirm close guard', () => {
  test('let the order be left only when its page confirms closing it', async () => {
    const page = { confirmClose: vi.fn(async () => false) };

    expect(await leave(page)).toBe(false);

    page.confirmClose.mockResolvedValueOnce(true);
    expect(await leave(page)).toBe(true);
  });
});

const leave = (page: { confirmClose(): Promise<boolean> }) =>
  confirmCloseGuard(page, {} as ActivatedRouteSnapshot, {} as RouterStateSnapshot, {} as RouterStateSnapshot);
