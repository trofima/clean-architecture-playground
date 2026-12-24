import { expect, test, vi } from 'vitest';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatDialogRef } from '@angular/material/dialog';
import { Subject } from 'rxjs';
import { bindDialogClose } from './bind-dialog-close';

test('forward backdrop and keyboard events only while closing is enabled and the dialog is alive', () => {
  const clicks = new Subject<MouseEvent>();
  const keys = new Subject<KeyboardEvent>();
  const dialog = { backdropClick: () => clicks, keydownEvents: () => keys };
  TestBed.configureTestingModule({ providers: [{ provide: MatDialogRef, useValue: dialog }] });
  const controller = { close: vi.fn(), keydown: vi.fn() };
  const busy = signal(true);
  TestBed.runInInjectionContext(() => bindDialogClose(controller, busy));
  const escape = new KeyboardEvent('keydown', { key: 'Escape' });
  const attemptClose = () => {
    clicks.next(new MouseEvent('click'));
    keys.next(escape);
  };

  attemptClose();
  expect(controller.close).not.toHaveBeenCalled();
  expect(controller.keydown).not.toHaveBeenCalled();

  busy.set(false);
  attemptClose();
  expect(controller.close).toHaveBeenCalledExactlyOnceWith();
  expect(controller.keydown).toHaveBeenCalledExactlyOnceWith(escape);

  TestBed.resetTestingModule();
  attemptClose();
  expect(controller.close).toHaveBeenCalledTimes(1);
  expect(controller.keydown).toHaveBeenCalledTimes(1);
});
