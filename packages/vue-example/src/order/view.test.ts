import {mount} from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import {assert, describe, it, vi} from 'vitest'
import type {OrderController, OrderViewModel} from './presenter'
import OrderView from './view.vue'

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

const mountView = (viewModel: OrderViewModel, controller = makeController()) => ({
  controller,
  wrapper: mount(OrderView, {
    props: {viewModel, controller},
    global: {plugins: [PrimeVue]},
  }),
})

describe('OrderView', () => {
  it('renders loading state with disabled controls', () => {
    const {wrapper} = mountView({
      state: 'loading',
      saving: false,
      backButton: {label: 'Back', disabled: true},
      saveButton: {label: 'Save', disabled: true},
      disabled: false,
      data: undefined,
      fieldErrors: {},
      error: undefined,
    })

    assert.include(wrapper.find('[role="status"]').text(), 'Loading order...')
    assert.equal(wrapper.find('h1').text(), 'Order')
    assert.isDefined(wrapper.find('#back').attributes('disabled'))
    assert.isDefined(wrapper.find('#save').attributes('disabled'))
    wrapper.unmount()
  })

  it('renders error message when loading failed', () => {
    const {wrapper} = mountView({
      state: 'error',
      saving: false,
      backButton: {label: 'Back', disabled: false},
      saveButton: {label: 'Save', disabled: true},
      disabled: false,
      data: undefined,
      fieldErrors: {},
      error: {title: 'Order loading failed with error', description: 'Order not found (not-found)'},
    })

    assert.include(wrapper.text(), 'Order loading failed with error')
    assert.include(wrapper.text(), 'Order not found (not-found)')
    wrapper.unmount()
  })

  it('renders order data, field errors, and dispatches edit, close, and save actions', async () => {
    const {wrapper, controller} = mountView(makeContentViewModel({
      fieldErrors: {
        paymentStatus: {code: 'invalid', message: 'Invalid payment'},
        fulfillmentStatus: {code: 'invalid', message: 'Invalid fulfillment'},
        shippingAddress: {code: 'required', message: 'Shipping address is required'},
      },
    }))

    assert.include(wrapper.find('h1').text(), 'Order #42')
    assert.equal((wrapper.find('#user-name').element as HTMLInputElement).value, 'Alice Smith')
    assert.equal((wrapper.find('#sum').element as HTMLInputElement).value, '$1,234.50')
    assert.equal((wrapper.find('#created-date').element as HTMLInputElement).value, '2023-11-12, 08:12')
    assert.equal((wrapper.find('#updated-date').element as HTMLInputElement).value, '2024-12-24, 17:57')
    assert.equal((wrapper.find('#billing-address').element as HTMLInputElement).value, '100 Billing Ave')
    assert.include(wrapper.text(), 'Invalid payment')
    assert.include(wrapper.text(), 'Invalid fulfillment')
    assert.include(wrapper.text(), 'Shipping address is required')

    const selects = wrapper.findAllComponents(Select)
    selects[0]?.vm.$emit('update:modelValue', 'paid')
    selects[1]?.vm.$emit('update:modelValue', 'fulfilled')

    const shippingInput = wrapper.findAllComponents(InputText).find((c) => c.attributes('id') === 'shipping-address')!
    shippingInput.vm.$emit('update:modelValue', 'New Address 99')
    shippingInput.vm.$emit('update:modelValue', undefined)

    assert.deepEqual(vi.mocked(controller.change).mock.calls, [
      ['paymentStatus', 'paid'],
      ['fulfillmentStatus', 'fulfilled'],
      ['shippingAddress', 'New Address 99'],
      ['shippingAddress', ''],
    ])

    await wrapper.find('#back').trigger('click')
    assert.equal(vi.mocked(controller.close).mock.calls.length, 1)

    await wrapper.find('form').trigger('submit')
    assert.equal(vi.mocked(controller.save).mock.calls.length, 1)
    wrapper.unmount()
  })

  it('shows progress bar and disables fields while saving', () => {
    const {wrapper} = mountView(makeContentViewModel({
      saving: true,
      disabled: true,
      backButton: {label: 'Back', disabled: true},
      saveButton: {label: 'Saving...', disabled: true},
    }))

    assert.isTrue(wrapper.find('[role="progressbar"]').exists())
    assert.isDefined(wrapper.find('#shipping-address').attributes('disabled'))
    assert.equal(wrapper.find('#save').text(), 'Saving...')
    wrapper.unmount()
  })
})
