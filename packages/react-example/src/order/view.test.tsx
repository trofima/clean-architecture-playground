import {MantineProvider} from '@mantine/core'
import {cleanup, fireEvent, render, screen} from '@testing-library/react'
import {afterEach, assert, describe, it, vi} from 'vitest'
import type {OrderViewModel} from './presenter'
import {OrderView, type OrderController} from './view'

const makeController = (): OrderController => ({
  initialize: vi.fn().mockResolvedValue(undefined),
  change: vi.fn(),
  close: vi.fn().mockResolvedValue(undefined),
  confirmClose: vi.fn().mockResolvedValue(true),
  save: vi.fn().mockResolvedValue(undefined),
})

const makeContentViewModel = (overrides: Partial<OrderViewModel> = {}): OrderViewModel => ({
  state: 'content',
  saving: false,
  backButton: {label: 'Back', disabled: false},
  saveButton: {label: 'Save', disabled: false},
  disabled: false,
  data: {
    id: '42',
    user: 'Alice Smith',
    billingAddress: '100 Billing Ave',
    createdDate: '2023-11-12, 08:12',
    updatedDate: '2024-12-24, 17:57',
    sum: '$1,234.50',
    paymentStatus: 'unpaid',
    fulfillmentStatus: 'pending',
    shippingAddress: '200 Shipping St',
  },
  fieldErrors: {},
  error: undefined,
  ...overrides,
})

const renderView = (viewModel: OrderViewModel, controller = makeController()) => ({
  controller,
  ...render(
    <MantineProvider>
      <OrderView viewModel={viewModel} controller={controller} />
    </MantineProvider>,
  ),
})

describe('OrderView', () => {
  afterEach(() => cleanup())

  it('renders loading state with disabled controls', () => {
    renderView({
      state: 'loading',
      saving: false,
      backButton: {label: 'Back', disabled: true},
      saveButton: {label: 'Save', disabled: true},
      disabled: false,
      data: undefined,
      fieldErrors: {},
      error: undefined,
    })

    assert.isNotNull(screen.getByRole('status'))
    assert.include(screen.getByRole('status').textContent, 'Loading order...')
    assert.equal(screen.getByRole('heading', {level: 1}).textContent, 'Order')
    assert.isTrue((screen.getByRole('button', {name: 'Back'}) as HTMLButtonElement).disabled)
    assert.isTrue((screen.getByRole('button', {name: 'Save'}) as HTMLButtonElement).disabled)
  })

  it('renders error alert when loading failed', () => {
    renderView({
      state: 'error',
      saving: false,
      backButton: {label: 'Back', disabled: false},
      saveButton: {label: 'Save', disabled: true},
      disabled: false,
      data: undefined,
      fieldErrors: {},
      error: {title: 'Order loading failed with error', description: 'Order not found (not-found)'},
    })

    assert.isNotNull(screen.getByText('Order loading failed with error'))
    assert.isNotNull(screen.getByText('Order not found (not-found)'))
  })

  it('renders order data, inspector fields, field errors, and dispatches user actions', () => {
    const viewModel = makeContentViewModel({
      fieldErrors: {
        paymentStatus: {code: 'invalid', message: 'Invalid payment'},
        fulfillmentStatus: {code: 'invalid', message: 'Invalid fulfillment'},
        shippingAddress: {code: 'required', message: 'Shipping address is required'},
      },
    })
    const {controller, container} = renderView(viewModel)

    assert.equal(screen.getByRole('heading', {level: 1}).textContent, 'Order #42')
    assert.equal((container.querySelector('#user-name') as HTMLInputElement).value, 'Alice Smith')
    assert.equal((container.querySelector('#sum') as HTMLInputElement).value, '$1,234.50')
    assert.equal((container.querySelector('#created-date') as HTMLInputElement).value, '2023-11-12, 08:12')
    assert.equal((container.querySelector('#updated-date') as HTMLInputElement).value, '2024-12-24, 17:57')
    assert.equal((container.querySelector('#billing-address') as HTMLInputElement).value, '100 Billing Ave')
    assert.isNotNull(screen.getByText('Invalid payment'))
    assert.isNotNull(screen.getByText('Invalid fulfillment'))
    assert.isNotNull(screen.getByText('Shipping address is required'))

    const shippingInput = container.querySelector('#shipping-address') as HTMLInputElement
    fireEvent.change(shippingInput, {target: {value: 'New Address 99'}})
    assert.deepEqual(vi.mocked(controller.change).mock.calls[0], ['shippingAddress', 'New Address 99'])

    fireEvent.click(container.querySelector('#payment-status') as HTMLElement)
    fireEvent.click(screen.getByRole('option', {name: 'paid'}))
    assert.deepEqual(vi.mocked(controller.change).mock.calls[1], ['paymentStatus', 'paid'])

    fireEvent.click(container.querySelector('#fulfillment-status') as HTMLElement)
    fireEvent.click(screen.getByRole('option', {name: 'fulfilled'}))
    assert.deepEqual(vi.mocked(controller.change).mock.calls[2], ['fulfillmentStatus', 'fulfilled'])

    fireEvent.click(screen.getByRole('button', {name: 'Back'}))
    assert.equal(vi.mocked(controller.close).mock.calls.length, 1)

    const form = container.querySelector('form') as HTMLFormElement
    fireEvent.submit(form)
    assert.equal(vi.mocked(controller.save).mock.calls.length, 1)
  })

  it('shows progress indicator and disables inputs while saving', () => {
    const {container} = renderView(makeContentViewModel({
      saving: true,
      disabled: true,
      backButton: {label: 'Back', disabled: true},
      saveButton: {label: 'Saving...', disabled: true},
    }))

    assert.isNotNull(container.querySelector('.mantine-Progress-root'))
    assert.isTrue((container.querySelector('#shipping-address') as HTMLInputElement).disabled)
    assert.isTrue((screen.getByRole('button', {name: 'Saving...'}) as HTMLButtonElement).disabled)
  })
})
