import {createMemoryHistory} from '@tanstack/react-router'
import {act, cleanup, render, screen} from '@testing-library/react'
import {afterEach, assert, describe, it, vi} from 'vitest'
import type {OrderListPresentation, OrderPresentation, PresentationContainer} from '@clean-architecture-playground/core'
import {App} from './App'
import type {AppDependencies, OrderManagementInstance} from './common/app-context'
import {ReactPrompter} from './dependencies/prompter'
import {makeAppRouter} from './router'

const makeStubPresentation = <T, >(value: T): PresentationContainer<T> => ({
  get: ((selector?: (p: T) => unknown) => (selector ? selector(value) : value)) as PresentationContainer<T>['get'],
  subscribe: () => () => {},
  unsubscribe: () => {},
})

const makeDependencies = (): AppDependencies => {
  const fakeOrder = {
    presentation: makeStubPresentation<OrderPresentation>({status: 'loading'}),
    render: vi.fn().mockResolvedValue(undefined),
    changeField: vi.fn(),
    save: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(undefined),
    confirmClose: vi.fn().mockResolvedValue(true),
    dispose: vi.fn(),
  }
  return {
    orderManagement: {
      makeOrder: vi.fn(() => fakeOrder),
      makeOrderList: vi.fn(),
    } as unknown as OrderManagementInstance,
    orderList: {
      presentation: makeStubPresentation<OrderListPresentation>({
        orders: [],
        total: 0,
        page: 0,
        pageSize: 10,
        totalPages: 0,
        loading: undefined,
        hasMore: false,
        canLoadMore: false,
        error: undefined,
      }),
      renderOnce: vi.fn().mockResolvedValue(undefined),
      update: vi.fn().mockResolvedValue(undefined),
      removeOrder: vi.fn().mockResolvedValue(undefined),
      openOrder: vi.fn().mockResolvedValue(undefined),
      dispose: vi.fn(),
    },
    prompter: new ReactPrompter(),
  }
}

describe('App and router', () => {
  afterEach(() => cleanup())

  it('renders order list at / and redirects unknown paths to /', async () => {
    const router = makeAppRouter(createMemoryHistory({initialEntries: ['/unknown/path']}))
    const dependencies = makeDependencies()

    render(<App dependencies={dependencies} router={router} />)

    assert.isNotNull(await screen.findByRole('heading', {level: 1, name: 'Orders'}))
    assert.equal(router.state.location.pathname, '/')
  })

  it('renders order page at /orders/$id', async () => {
    const router = makeAppRouter(createMemoryHistory({initialEntries: ['/orders/99']}))
    const dependencies = makeDependencies()

    render(<App dependencies={dependencies} router={router} />)

    assert.isNotNull(await screen.findByRole('status'))
    assert.equal(router.state.location.pathname, '/orders/99')
    await act(async () => {
      await router.navigate({to: '/'})
    })
    assert.equal(router.state.location.pathname, '/')
  })
})
