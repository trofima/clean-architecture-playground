import {
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpRequest,
  HttpResponse,
  HttpStatusCode,
} from '@angular/common/http';
import { InjectionToken, inject } from '@angular/core';
import { map, timer } from 'rxjs';
import type { OrderDto } from '../orders/data-access/order';
import { FakeDatabase } from './fake-database';

/** How long the fake backend takes to answer, in milliseconds. */
export const FAKE_BACKEND_LATENCY = new InjectionToken<number>('FAKE_BACKEND_LATENCY', {
  providedIn: 'root',
  factory: () => 1000,
});

/**
 * Serves the `/api` endpoints from an in-memory database, so the app runs without a server.
 * Swap it for a real backend by removing it from the HTTP interceptors: nothing else changes.
 */
export const fakeBackendInterceptor: HttpInterceptorFn = (request, next) => {
  const route = findRoute(request);
  if (!route) return next(request);

  const database = inject(FakeDatabase);
  // The request is handled once the latency has passed, as a server would only answer later
  return timer(inject(FAKE_BACKEND_LATENCY)).pipe(map(() => route.handle(database, request, route.params)));
};

type Handler = (database: FakeDatabase, request: HttpRequest<unknown>, params: string[]) => HttpResponse<unknown>;

const routes: { method: string; path: RegExp; handle: Handler }[] = [
  {
    method: 'GET',
    path: /^\/api\/orders$/,
    handle: (database, { params }) =>
      ok(database.listOrders(Number(params.get('offset') ?? 0), Number(params.get('limit') ?? 10))),
  },
  {
    method: 'GET',
    path: /^\/api\/orders\/([^/]+)$/,
    handle: (database, _, [id]) => ok(database.findOrder(id) ?? notFound(`Order "${id}" not found`)),
  },
  {
    method: 'PUT',
    path: /^\/api\/orders\/([^/]+)$/,
    handle: (database, { body }, [id]) =>
      ok(database.saveOrder({ ...(body as OrderDto), id }) ?? notFound(`Order "${id}" not found`)),
  },
  {
    method: 'DELETE',
    path: /^\/api\/orders\/([^/]+)$/,
    handle: (database, _, [id]) =>
      database.removeOrder(id) ? new HttpResponse({ status: HttpStatusCode.NoContent }) : notFound(`Order "${id}" not found`),
  },
  {
    method: 'GET',
    path: /^\/api\/users$/,
    handle: (database, { params }) => ok(database.findUsers(params.get('ids')?.split(',') ?? [])),
  },
  {
    method: 'GET',
    path: /^\/api\/users\/([^/]+)$/,
    handle: (database, _, [id]) => ok(database.findUser(id) ?? notFound(`User "${id}" not found`)),
  },
];

const findRoute = (request: HttpRequest<unknown>) => {
  const path = request.url.split('?')[0];
  for (const route of routes) {
    const match = route.method === request.method ? route.path.exec(path) : null;
    if (match) return { handle: route.handle, params: match.slice(1).map(decodeURIComponent) };
  }
  return undefined;
};

const ok = (body: unknown) => new HttpResponse({ status: HttpStatusCode.Ok, body });

const notFound = (message: string): never => {
  throw new HttpErrorResponse({
    status: HttpStatusCode.NotFound,
    statusText: 'Not Found',
    error: { message, code: 'not-found' },
  });
};
