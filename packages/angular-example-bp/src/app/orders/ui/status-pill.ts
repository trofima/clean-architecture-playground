import { Component, computed, input } from '@angular/core';
import type { FulfillmentStatus, PaymentStatus } from '../data-access/order';

@Component({
  selector: 'app-status-pill',
  template: '{{ status() }}',
  host: { '[class]': 'tone()' },
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 2px 10px;
      border: 1px solid var(--app-border-strong);
      border-radius: 6px;
      background: var(--app-surface-raised);
      font-size: 0.875rem;
      text-transform: capitalize;
    }

    :host::before {
      content: '';
      width: 6px;
      height: 6px;
      border-radius: 50%;
    }

    :host(.success)::before {
      background: var(--app-success);
    }

    :host(.pending)::before {
      background: var(--app-pending);
    }
  `,
})
export class StatusPill {
  readonly status = input.required<PaymentStatus | FulfillmentStatus>();

  protected readonly tone = computed(() => {
    const status = this.status();
    return status === 'paid' || status === 'fulfilled' ? 'success' : 'pending';
  });
}
