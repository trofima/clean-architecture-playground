import { TestBed } from '@angular/core/testing';
import type { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { Confirmation } from '../../shared/confirmation';
import { type HasUnsavedChanges, unsavedChangesGuard } from './unsaved-changes.guard';

describe('unsavedChangesGuard', () => {
  const setUp = (answer: boolean) => {
    const confirmation = { ask: vi.fn(async () => answer) };
    TestBed.configureTestingModule({ providers: [{ provide: Confirmation, useValue: confirmation }] });
    const leave = (page: HasUnsavedChanges) =>
      TestBed.runInInjectionContext(() =>
        unsavedChangesGuard(page, {} as ActivatedRouteSnapshot, {} as RouterStateSnapshot, {} as RouterStateSnapshot),
      );
    return { confirmation, leave };
  };

  it('lets the user leave a page without unsaved changes without asking', () => {
    const { confirmation, leave } = setUp(false);

    expect(leave({ hasUnsavedChanges: () => false })).toBe(true);
    expect(confirmation.ask).not.toHaveBeenCalled();
  });

  it('asks before leaving a page with unsaved changes', async () => {
    const { confirmation, leave } = setUp(true);

    expect(await leave({ hasUnsavedChanges: () => true })).toBe(true);
    expect(confirmation.ask).toHaveBeenCalledWith({
      title: 'Discard changes?',
      message: 'Changes will be lost. Are you sure you want to close this order?',
      confirmLabel: 'Discard',
      tone: 'warning',
    });
  });

  it('keeps the user on the page when they do not confirm', async () => {
    const { leave } = setUp(false);

    expect(await leave({ hasUnsavedChanges: () => true })).toBe(false);
  });
});
