import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { UserStoreError, type RequestOptions, type UserRecord, type UserStore } from '@clean-architecture-playground/core';
import { BACKEND_URL, send } from './backend';

// Core's user store over the dummy backend's HTTP API
@Injectable({
  providedIn: 'root',
})
export class HttpUserStore implements UserStore {
  readonly #http = inject(HttpClient);
  readonly #url = `${inject(BACKEND_URL)}/users`;

  getUser(id: string, { signal }: RequestOptions = {}) {
    return send(this.#http.get<UserRecord>(`${this.#url}/${encodeURIComponent(id)}`), UserStoreError, signal);
  }

  getUsers(ids: string[], { signal }: RequestOptions = {}) {
    return send(this.#http.get<UserRecord[]>(this.#url, { params: { ids: ids.join(',') } }), UserStoreError, signal);
  }
}
