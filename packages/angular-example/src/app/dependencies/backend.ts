import { HttpErrorResponse } from '@angular/common/http';
import { InjectionToken } from '@angular/core';
import { Observable, firstValueFrom, fromEvent, takeUntil } from 'rxjs';

/** Where the dummy backend answers. The dev server proxies `/api` to it (see proxy.conf.json). */
export const BACKEND_URL = new InjectionToken<string>('BACKEND_URL', {
  providedIn: 'root',
  factory: () => '/api',
});

type StoreErrorClass = new (message: string, options?: { code?: string; cause?: unknown }) => Error;

// Core awaits its stores and cancels them with an AbortSignal; HttpClient answers with an observable,
// cancelled by unsubscribing. This sends the request, cancels it when the signal aborts,
// and turns a failed answer into the store's error.
export const send = async <T>(request: Observable<T>, StoreError: StoreErrorClass, signal?: AbortSignal) => {
  signal?.throwIfAborted();
  try {
    return await firstValueFrom(signal ? request.pipe(takeUntil(fromEvent(signal, 'abort'))) : request);
  } catch (error) {
    // Cut short by the abort: fail with its reason
    signal?.throwIfAborted();
    throw toStoreError(error, StoreError);
  }
};

// The backend answers failures with {message, code}; anything else is the network's or the proxy's
const toStoreError = (error: unknown, StoreError: StoreErrorClass) => {
  if (!(error instanceof HttpErrorResponse)) return error;
  const { message, code } = error.error ?? {};
  if (typeof message === 'string') return new StoreError(message, { code, cause: error });
  return error.status === 0
    ? new StoreError('The backend is unreachable', { code: 'unreachable', cause: error })
    : new StoreError(`The backend failed with ${error.status} ${error.statusText}`, { code: 'backend-failure', cause: error });
};
