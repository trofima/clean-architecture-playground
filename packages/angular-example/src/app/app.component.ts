import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  OnDestroy,
  OnInit,
  afterNextRender,
  signal,
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Subscription } from 'rxjs';
import { AngularNavigator, AppRoute } from './dependencies/navigator';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './app.component.css',
})
export class AppComponent implements OnInit, OnDestroy {
  readonly isOrderOpen = signal(false);
  readonly orderId = signal('');

  constructor(
    navigator: AngularNavigator,
    title: Title,
    injector: Injector,
  ) {
    this.#navigator = navigator;
    this.#title = title;
    this.#injector = injector;
  }

  ngOnInit() {
    this.#applyRoute(this.#navigator.currentRoute, true);
    this.#routeSubscription = this.#navigator.route$.subscribe((route) => {
      this.#applyRoute(route, false);
    });
  }

  ngOnDestroy() {
    this.#routeSubscription?.unsubscribe();
  }

  #applyRoute(route: AppRoute, isInitial: boolean) {
    const nextIsOrderOpen = route.pathname === '/order';
    const nextOrderId = route.query['id'] ?? '';
    const visibilityChanged = !isInitial && nextIsOrderOpen !== this.isOrderOpen();

    if (visibilityChanged && nextIsOrderOpen && typeof window !== 'undefined') {
      this.#savedScrollY = window.scrollY;
    }

    this.isOrderOpen.set(nextIsOrderOpen);
    this.orderId.set(nextOrderId);
    this.#title.setTitle(
      nextIsOrderOpen
        ? `Order #${nextOrderId} — Angular Example`
        : 'Order List — Angular Example',
    );

    if (visibilityChanged && typeof window !== 'undefined') {
      const targetScrollY = nextIsOrderOpen ? 0 : this.#savedScrollY;
      afterNextRender(() => {
        window.scrollTo(0, targetScrollY);
      }, { injector: this.#injector });
    }
  }

  #navigator: AngularNavigator;
  #title: Title;
  #injector: Injector;
  #savedScrollY = 0;
  #routeSubscription?: Subscription;
}
