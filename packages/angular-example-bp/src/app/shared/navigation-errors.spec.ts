import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withRouterConfig } from '@angular/router';
import { Notifications } from './notifications';
import { withNavigationErrorNotifications } from './navigation-errors';

@Component({ template: '' })
class Page {}

describe('withNavigationErrorNotifications', () => {
  it('notifies why a navigation failed, which then resolves to false', async () => {
    const notifications = { error: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [
            { path: '', component: Page },
            { path: 'broken', loadComponent: () => Promise.reject(new Error('Failed to fetch dynamically imported module')) },
          ],
          withRouterConfig({ resolveNavigationPromiseOnError: true }),
          withNavigationErrorNotifications(),
        ),
        { provide: Notifications, useValue: notifications },
      ],
    });
    const router = TestBed.inject(Router);

    expect(await router.navigateByUrl('/broken')).toBe(false);
    expect(notifications.error).toHaveBeenCalledWith('Failed to fetch dynamically imported module');
  });
});
