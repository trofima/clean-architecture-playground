import { Injectable } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Location } from '@angular/common';
import { BehaviorSubject, Observable, distinctUntilChanged, filter } from 'rxjs';

export interface AppRoute {
  url: string;
  pathname: string;
  query: Record<string, string>;
}

export interface Navigator {
  open(path: string): Promise<void>;
  openModal(path: string): Promise<void>;
  close(): Promise<void>;
}

const parseRoute = (url: string): AppRoute => {
  const parsed = new URL(url, 'http://localhost');
  return {
    url: `${parsed.pathname}${parsed.search}`,
    pathname: parsed.pathname,
    query: Object.fromEntries(parsed.searchParams.entries()),
  };
};

const currentLocationUrl = (): string =>
  typeof window !== 'undefined' ? `${window.location.pathname}${window.location.search}` : '/';

@Injectable({
  providedIn: 'root',
})
export class AngularNavigator implements Navigator {
  readonly route$: Observable<AppRoute>;

  constructor(
    router: Router,
    location: Location,
  ) {
    this.#router = router;
    this.#location = location;

    const initialUrl = currentLocationUrl();
    this.#history = [initialUrl];
    this.#route = new BehaviorSubject<AppRoute>(parseRoute(initialUrl));
    this.route$ = this.#route.asObservable().pipe(
      distinctUntilChanged((prev, next) => prev.url === next.url),
    );

    if (typeof window !== 'undefined') {
      // The app restores scroll itself; the browser's restoration would fight it on back navigation
      window.history.scrollRestoration = 'manual';
    }

    this.#router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        const nextRoute = parseRoute(event.urlAfterRedirects);
        if (this.#history.length > 1 && this.#history.at(-2) === nextRoute.url) {
          this.#history.pop();
        }
        this.#route.next(nextRoute);
      });
  }

  get currentRoute(): AppRoute {
    return this.#route.getValue();
  }

  async open(url: string) {
    const nextRoute = parseRoute(url);
    this.#history.push(nextRoute.url);
    await this.#router.navigateByUrl(nextRoute.url);
    this.#route.next(nextRoute);
  }

  async openModal(url: string) {
    await this.open(url);
  }

  async close() {
    if (this.#history.length > 1) {
      this.#history.pop();
      const previousUrl = this.#history.at(-1) ?? '/';
      this.#location.back();
      this.#route.next(parseRoute(previousUrl));
    } else {
      await this.open('/');
    }
  }

  #router: Router;
  #location: Location;
  #history: string[];
  #route: BehaviorSubject<AppRoute>;
}
