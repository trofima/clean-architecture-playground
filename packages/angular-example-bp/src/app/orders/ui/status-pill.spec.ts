import { TestBed } from '@angular/core/testing';
import { StatusPill } from './status-pill';

describe('StatusPill', () => {
  const render = async (status: 'paid' | 'unpaid' | 'pending' | 'fulfilled') => {
    const fixture = TestBed.createComponent(StatusPill);
    fixture.componentRef.setInput('status', status);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  };

  it('shows the status', async () => {
    expect((await render('unpaid')).textContent).toBe('unpaid');
  });

  it('tones paid and fulfilled statuses as success, and the rest as pending', async () => {
    expect((await render('paid')).className).toBe('success');
    expect((await render('fulfilled')).className).toBe('success');
    expect((await render('unpaid')).className).toBe('pending');
    expect((await render('pending')).className).toBe('pending');
  });
});
