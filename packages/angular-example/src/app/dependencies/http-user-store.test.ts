import { expect, onTestFinished } from 'vitest';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { UserStoreError, type UserRecord } from '@clean-architecture-playground/core';
import { BACKEND_URL } from './backend';
import { HttpUserStore } from './http-user-store';

suite('http user store', () => {
  test('get a user by its id', async () => {
    const { store, backend } = setUp();

    const answer = store.getUser('1');
    const request = backend.expectOne('https://backend.test/api/users/1');
    request.flush(users[0]);

    expect(request.request.method).toBe('GET');
    expect(await answer).toEqual(users[0]);
  });

  test('get users by their ids', async () => {
    const { store, backend } = setUp();

    const answer = store.getUsers(['1', '2']);
    const request = backend.expectOne((req) => req.url === 'https://backend.test/api/users');
    request.flush(users);

    expect(request.request.urlWithParams).toBe('https://backend.test/api/users?ids=1,2');
    expect(await answer).toEqual(users);
  });

  test('fail as the backend tells', async () => {
    const { store, backend } = setUp();

    const answer = store.getUser('11');
    backend.expectOne('https://backend.test/api/users/11')
      .flush({ message: 'User "11" is not found', code: 'not-found' }, { status: 404, statusText: 'Not Found' });

    const error = await answer.catch((reason: unknown) => reason);
    expect(error).toBeInstanceOf(UserStoreError);
    expect((error as UserStoreError).message).toBe('User "11" is not found');
    expect((error as UserStoreError).code).toBe('not-found');
  });

  test('cancel the request when aborted', async () => {
    const { store, backend } = setUp();
    const abortController = new AbortController();

    const answer = store.getUsers(['1'], { signal: abortController.signal });
    const request = backend.expectOne((req) => req.url === 'https://backend.test/api/users');
    abortController.abort();

    expect(request.cancelled).toBe(true);
    expect(((await answer.catch((reason: unknown) => reason)) as DOMException).name).toBe('AbortError');
  });
});

const setUp = () => {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: BACKEND_URL, useValue: 'https://backend.test/api' },
    ],
  });
  const backend = TestBed.inject(HttpTestingController);
  onTestFinished(() => backend.verify());
  return { store: TestBed.inject(HttpUserStore), backend };
};

const users: UserRecord[] = [
  { id: '1', name: 'Punjk Srenjk', billingAddress: 'Ukraine, Sevastopol, Kvitucha St, 48' },
  { id: '2', name: 'Chmykh Zhvykh', billingAddress: 'Ukraine, Donetsk, Lisnyi blvd, 1' },
];
