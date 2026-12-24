import { inputBinding, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { FulfillmentStatus, PaymentStatus } from '../data-access/order';
import { StatusPill } from './status-pill';

describe('StatusPill', () => {
  it('updates the tone when the order status changes', async () => {
    const status = signal<PaymentStatus | FulfillmentStatus>('unpaid');
    const fixture = TestBed.createComponent(StatusPill, { bindings: [inputBinding('status', status)] });
    const pill: HTMLElement = fixture.nativeElement;

    for (const [value, tone] of [
      ['unpaid', 'pending'],
      ['paid', 'success'],
      ['pending', 'pending'],
      ['fulfilled', 'success'],
    ] as const) {
      status.set(value);
      await fixture.whenStable();
      expect(pill.classList.contains(tone)).toBe(true);
    }
  });
});
