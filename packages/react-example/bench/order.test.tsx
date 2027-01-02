import {MantineProvider} from '@mantine/core'
import {render} from '@testing-library/react'
import {expect, it} from 'vitest'
import type {OrderPresentation} from '@clean-architecture-playground/core'
import {presentOrder, type OrderViewModel} from '../src/order/presenter'
import {OrderView, SaveButton, ShippingAddress, StatusFields} from '../src/order/view'
import type {OrderController} from '../src/order/controller'

// Both levels import the same modules. Testing Library cleans up after each test.
const controller: OrderController = {
  initialize: async () => {},
  close: async () => {},
  confirmClose: async () => true,
  change: () => {},
  save: async () => {},
}

const editing = {
  status: 'editing',
  order: {
    id: '1', createdDate: '2024-01-01T00:00:00Z', updatedDate: '2024-01-01T00:00:00Z',
    user: {id: '1', name: 'A Name', billingAddress: 'Billing address'},
    sum: 25, paymentStatus: 'unpaid', fulfillmentStatus: 'pending', shippingAddress: 'Shipping address',
  },
  canSave: false, closeNeedsConfirmation: false, fieldErrors: {},
} satisfies OrderPresentation

const renderOrderView = ({content, saveButton, ...rest}: OrderViewModel) => (
  <OrderView
    {...rest}
    heading={content?.heading}
    inspector={content?.inspector}
    saveButton={<SaveButton {...saveButton} />}
    statusFields={content && <StatusFields statuses={content.statuses} controller={controller} />}
    shippingAddress={content && <ShippingAddress address={content.address} controller={controller} />}
    controller={controller}
  />
)

type Scenario = {
  name: string
  input: OrderPresentation
  expected: string | boolean
  unit: (model: OrderViewModel) => unknown
  component: (dom: HTMLElement) => unknown
}

const saveDisabled = {
  unit: (model: OrderViewModel) => model.saveButton.disabled,
  component: (dom: HTMLElement) => dom.querySelector<HTMLButtonElement>('#save')!.disabled,
}
const scenarios: Scenario[] = [
  {name: 'unchanged', input: editing, expected: true, ...saveDisabled},
  {name: 'modified', input: {...editing, canSave: true, closeNeedsConfirmation: true}, expected: false, ...saveDisabled},
  {
    name: 'saving', input: {...editing, status: 'saving'}, expected: true,
    unit: model => model.content?.address.disabled,
    component: dom => dom.querySelector<HTMLInputElement>('#shipping-address')!.disabled,
  },
  {
    name: 'invalid address',
    input: {...editing, order: {...editing.order, shippingAddress: ''},
      fieldErrors: {shippingAddress: {code: 'required', message: 'Shipping address is required'}}},
    expected: 'Shipping address is required',
    unit: model => model.content?.address.error,
    component: dom => dom.querySelector('#shipping-address-error')!.textContent,
  },
  {
    name: 'load failed', input: {status: 'failed', error: {message: 'Network error', code: '503'}},
    expected: 'Network error (503)',
    unit: model => model.error?.description,
    component: dom => {
      const descriptionId = dom.querySelector('[role="alert"]')!.getAttribute('aria-describedby')!
      return dom.ownerDocument.getElementById(descriptionId)!.textContent
    },
  },
]

const level = process.env.BENCH_LEVEL
const count = Number(process.env.BENCH_COUNT)
if ((level !== 'unit' && level !== 'component') || !Number.isSafeInteger(count) || count <= 0 || count % scenarios.length)
  throw new Error('Run via research/tests/scripts/bench-levels.mjs')

for (let i = 0; i < count; i++) {
  const scenario = scenarios[i % scenarios.length]!
  it(`${i + 1} ${scenario.name}`, () => {
    const model = presentOrder(scenario.input)
    const actual = level === 'unit'
      ? scenario.unit(model)
      : scenario.component(render(
        <MantineProvider>{renderOrderView(model)}</MantineProvider>,
      ).container)
    expect(actual).toBe(scenario.expected)
  })
}
