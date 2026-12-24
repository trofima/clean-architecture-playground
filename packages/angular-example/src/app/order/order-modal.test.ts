import { expect, test, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { OrderModal } from './order-modal';

test('replace the modal only when the order ID changes and release it on route teardown', async () => {
  const paramMap = new BehaviorSubject(convertToParamMap({ id: '1' }));
  const dialog = () => ({
    close: vi.fn(),
    componentInstance: { confirmClose: vi.fn(async () => false) },
  });
  const first = dialog();
  const second = dialog();
  const open = vi.fn().mockReturnValueOnce(first).mockReturnValueOnce(second);
  TestBed.configureTestingModule({
    providers: [
      { provide: ActivatedRoute, useValue: { paramMap } },
      { provide: MatDialog, useValue: { open } },
    ],
  });
  const route = TestBed.createComponent(OrderModal);
  expect(open).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ data: { id: '1' } }));

  paramMap.next(convertToParamMap({ id: '1' }));
  expect(open).toHaveBeenCalledTimes(1);
  paramMap.next(convertToParamMap({ id: '2' }));
  expect(first.close).toHaveBeenCalledTimes(1);
  expect(open).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ data: { id: '2' } }));
  expect(await route.componentInstance.confirmClose()).toBe(false);
  expect(second.componentInstance.confirmClose).toHaveBeenCalledTimes(1);

  route.destroy();
  expect(second.close).toHaveBeenCalledTimes(1);
  paramMap.next(convertToParamMap({ id: '3' }));
  expect(open).toHaveBeenCalledTimes(2);
});
