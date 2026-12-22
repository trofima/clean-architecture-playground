import {beforeEach, describe, expect, it, vi} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {html} from 'lit'
import {ApiError} from '../api/api-error.js'
import type {OrderRecord} from '../api/types.js'
import {hold, makeFakeServices, makeOrderRecord, makeUser, settle, type FakeServices} from '../../test/fixtures.js'
import type {OrderPage} from './order-page.js'
import './order-page.js'

describe('<order-page>', () => {
  let services: FakeServices
  let element: OrderPage

  beforeEach(() => {
    services = makeFakeServices()
  })

  const mount = async (orderId = '1') => {
    const {container} = page.render(html`<order-page .services=${services} order-id=${orderId}></order-page>`)
    element = container.querySelector('order-page')!
    await element.updateComplete
    return element
  }

  // Mounts an order that is loaded and ready to be edited
  const mountLoaded = async (order: Partial<OrderRecord> = {}) => {
    const record = makeOrderRecord({id: '1', paymentStatus: 'unpaid', fulfillmentStatus: 'pending', shippingAddress: 'Slot St, 1', ...order})
    services.backend.getOrder.mockResolvedValue(record)
    await mount(record.id)
    await expect.element(heading()).toBeVisible()
    return record
  }

  const heading = () => page.getByRole('heading', {name: /^Order #/})
  const textbox = (name: string) => page.getByRole('textbox', {name, exact: true})
  const select = (name: string) => page.getByRole('combobox', {name, exact: true})
  const backButton = () => page.getByRole('button', {name: '← Back'})
  const saveButton = () => page.getByRole('button', {name: /^Sav/})
  const alert = () => page.getByRole('alert')
  const valueOf = (name: string) => (element.shadowRoot!.querySelector(`[name=${name}]`) as HTMLInputElement).value
  const hasErrorStyle = (name: string) => element.shadowRoot!.querySelector(`[name=${name}]`)!.classList.contains('invalid')

  const choose = async (field: string, option: string) => {
    await select(field).click()
    await page.getByRole('option', {name: option, exact: true}).click()
  }
  const changeShippingAddress = (value: string) => userEvent.fill(textbox('Shipping Address'), value)
  // What Enter does in a field of the form
  const submit = () => element.shadowRoot!.querySelector('form')!.requestSubmit()
  const leaveGuard = () => services.navigation.guardLeave.mock.lastCall![0]

  describe('loading', () => {
    it('shows loading with Back and Save disabled', async () => {
      hold(services.backend.getOrder)
      await mount()

      await expect.element(page.getByRole('status')).toHaveTextContent('Loading order...')
      await expect.element(backButton()).toBeDisabled()
      await expect.element(saveButton()).toBeDisabled()
    })

    it('requests the order of its id and the order\'s user', async () => {
      services.backend.getOrder.mockResolvedValue(makeOrderRecord({id: '7', user: 'u7'}))
      await mount('7')
      await expect.element(heading()).toBeVisible()

      expect(services.backend.getOrder).toHaveBeenCalledExactlyOnceWith('7', {signal: expect.any(AbortSignal)})
      expect(services.backend.getUser).toHaveBeenCalledExactlyOnceWith('u7', {signal: expect.any(AbortSignal)})
    })

    it('shows the loaded order', async () => {
      services.backend.getOrder.mockResolvedValue(makeOrderRecord({
        id: '7',
        user: 'u7',
        createdDate: '2023-11-12T08:12:01.010Z',
        updatedDate: '2024-12-24T17:57:03.444Z',
        sum: 1.125,
        paymentStatus: 'paid',
        fulfillmentStatus: 'fulfilled',
        shippingAddress: 'Template Ln, 3',
      }))
      services.backend.getUser.mockResolvedValue(makeUser({id: 'u7', name: 'Ada', billingAddress: 'Part Pl, 4'}))
      await mount('7')

      await expect.element(heading()).toHaveTextContent('Order #7')
      await expect.element(textbox('User Name')).toHaveValue('Ada')
      await expect.element(textbox('Sum')).toHaveValue('$1.13')
      await expect.element(textbox('Created Date')).toHaveValue('Nov 12, 2023, 8:12 AM')
      await expect.element(textbox('Updated Date')).toHaveValue('Dec 24, 2024, 5:57 PM')
      await expect.element(textbox('Shipping Address')).toHaveValue('Template Ln, 3')
      await expect.element(textbox('Billing Address')).toHaveValue('Part Pl, 4')
      expect(valueOf('paymentStatus')).toBe('paid')
      expect(valueOf('fulfillmentStatus')).toBe('fulfilled')
      await expect.element(backButton()).toBeEnabled()
      await expect.element(saveButton()).toBeDisabled()
    })

    it.each(['User Name', 'Sum', 'Created Date', 'Updated Date', 'Billing Address'])('shows %s read-only', async (name) => {
      await mountLoaded()

      await expect.element(textbox(name)).toHaveAttribute('readonly')
    })

    it.each([
      [{message: 'Oj vej', code: '001'}, 'Oj vej (001)'],
      [{message: 'Oj vavoj'}, 'Oj vavoj'],
    ] as [{message: string, code?: string}, string][])('shows the loading failure: %o', async ({message, code}, description) => {
      services.backend.getOrder.mockRejectedValue(new ApiError(message, code))
      await mount()

      await expect.element(alert()).toHaveTextContent(`Order loading failed with error ${description}`)
      await expect.element(backButton()).toBeEnabled()
      await expect.element(saveButton()).toBeDisabled()
    })

    it('shows the failure to load the user', async () => {
      services.backend.getUser.mockRejectedValue(new ApiError('No user', 'not-found'))
      await mount()

      await expect.element(alert()).toHaveTextContent('Order loading failed with error No user (not-found)')
    })

    it.each([
      {
        order: {...makeOrderRecord(), sum: -1},
        user: makeUser(),
        message: 'Invalid order record: has invalid fields: sum (invalid-record)',
      }, {
        order: makeOrderRecord(),
        user: {...makeUser(), name: null},
        message: 'Invalid user record: has invalid fields: name (invalid-record)',
      }, {
        order: 'not an order',
        user: makeUser(),
        message: 'Invalid order record: is not an object (invalid-record)',
      },
    ])('shows the failure, when the server answers invalid data: $message', async ({order, user, message}) => {
      services.backend.getOrder.mockResolvedValue(order)
      services.backend.getUser.mockResolvedValue(user)
      await mount()

      await expect.element(alert()).toHaveTextContent(`Order loading failed with error ${message}`)
    })

    describe('when given another order while loading', () => {
      it('shows only the latest order, when the previous one arrives later', async () => {
        const previous = hold(services.backend.getOrder)
        const latest = hold(services.backend.getOrder)
        await mount('previous')

        element.orderId = 'latest'
        await element.updateComplete
        latest.resolve(makeOrderRecord({id: 'latest'}))
        await expect.element(heading()).toHaveTextContent('Order #latest')
        previous.resolve(makeOrderRecord({id: 'previous'}))
        await settle()

        await expect.element(heading()).toHaveTextContent('Order #latest')
        expect(services.backend.getUser).toHaveBeenCalledOnce()
      })

      it('shows only the latest order, when the previous user arrives later', async () => {
        services.backend.getOrder.mockImplementation(async (id) => makeOrderRecord({id, user: `${id}User`}))
        const previousUser = hold(services.backend.getUser)
        const latestUser = hold(services.backend.getUser)
        await mount('previous')
        await expect.poll(() => services.backend.getUser.mock.calls.length).toBe(1)

        element.orderId = 'latest'
        await element.updateComplete
        previousUser.resolve(makeUser({id: 'previousUser'}))
        await settle()

        await expect.element(page.getByRole('status')).toHaveTextContent('Loading order...')
        latestUser.resolve(makeUser({id: 'latestUser'}))
        await expect.element(heading()).toHaveTextContent('Order #latest')
      })

      it('ignores the failure of the previous order', async () => {
        const previous = hold(services.backend.getOrder)
        const latest = hold(services.backend.getOrder)
        await mount('previous')

        element.orderId = 'latest'
        await element.updateComplete
        previous.reject(new ApiError('Oj vej', '001'))
        await settle()

        await expect.element(alert()).not.toBeInTheDocument()
        await expect.element(page.getByRole('status')).toHaveTextContent('Loading order...')
        latest.resolve(makeOrderRecord({id: 'latest'}))
        await expect.element(heading()).toHaveTextContent('Order #latest')
      })
    })

    it('loads no other order while saving', async () => {
      await mountLoaded()
      await choose('Payment Status', 'Paid')
      const saving = hold(services.backend.saveOrder)
      await saveButton().click()

      element.orderId = 'another'
      await element.updateComplete

      expect(services.backend.getOrder).toHaveBeenCalledOnce()
      await expect.element(saveButton()).toHaveAccessibleName('Saving...')
      saving.resolve(services.backend.saveOrder.mock.lastCall![0])
    })
  })

  describe('editing', () => {
    it.each([
      {field: 'Payment Status', name: 'paymentStatus', initial: {paymentStatus: 'unpaid' as const}, option: 'Paid', value: 'paid'},
      {field: 'Payment Status', name: 'paymentStatus', initial: {paymentStatus: 'paid' as const}, option: 'Unpaid', value: 'unpaid'},
      {field: 'Fulfillment Status', name: 'fulfillmentStatus', initial: {fulfillmentStatus: 'pending' as const}, option: 'Fulfilled', value: 'fulfilled'},
      {field: 'Fulfillment Status', name: 'fulfillmentStatus', initial: {fulfillmentStatus: 'fulfilled' as const}, option: 'Pending', value: 'pending'},
    ])('changes $field to $option', async ({field, name, initial, option, value}) => {
      await mountLoaded(initial)

      await choose(field, option)

      expect(valueOf(name)).toBe(value)
      await expect.element(saveButton()).toBeEnabled()
    })

    it('changes the shipping address', async () => {
      await mountLoaded({shippingAddress: 'old address'})

      await changeShippingAddress('new address')

      await expect.element(textbox('Shipping Address')).toHaveValue('new address')
      await expect.element(saveButton()).toBeEnabled()
    })

    it('allows saving only a changed order', async () => {
      await mountLoaded({paymentStatus: 'unpaid', fulfillmentStatus: 'pending'})

      await choose('Payment Status', 'Paid')
      await choose('Fulfillment Status', 'Fulfilled')
      await choose('Payment Status', 'Unpaid')
      await expect.element(saveButton()).toBeEnabled()

      await choose('Fulfillment Status', 'Pending')
      await expect.element(saveButton()).toBeDisabled()
    })

    it('shows an error for a blank shipping address, keeping what was typed', async () => {
      await mountLoaded()

      await changeShippingAddress('  ')

      await expect.element(textbox('Shipping Address')).toHaveAccessibleDescription('Shipping address is required')
      await expect.element(textbox('Shipping Address')).toHaveValue('  ')
      expect(hasErrorStyle('shippingAddress')).toBe(true)
      await expect.element(saveButton()).toBeDisabled()
    })

    it('removes the error, once the value is valid', async () => {
      await mountLoaded()
      await changeShippingAddress('')

      await changeShippingAddress('Lit Blvd, 5')

      await expect.element(textbox('Shipping Address')).toHaveAccessibleDescription('')
      expect(hasErrorStyle('shippingAddress')).toBe(false)
      await expect.element(saveButton()).toBeEnabled()
    })

    // The selects offer only allowed statuses: other values can come only from outside, e.g. browser extensions
    it.each([
      {name: 'paymentStatus', message: 'Payment status must be one of: paid, unpaid'},
      {name: 'fulfillmentStatus', message: 'Fulfillment status must be one of: pending, fulfilled'},
    ])('shows an error for a status, which is not allowed: $name', async ({name, message}) => {
      await mountLoaded()
      const statusSelect = element.shadowRoot!.querySelector(`[name=${name}]`) as HTMLInputElement

      statusSelect.value = 'refunded'
      statusSelect.dispatchEvent(new Event('change', {bubbles: true}))
      await element.updateComplete

      expect(statusSelect.getAttribute('hint')).toBe(message)
      expect(hasErrorStyle(name)).toBe(true)
      await expect.element(saveButton()).toBeDisabled()
    })

    it('keeps the errors of other fields', async () => {
      await mountLoaded()
      const paymentSelect = element.shadowRoot!.querySelector('[name=paymentStatus]') as HTMLInputElement
      const changePayment = (value: string) => {
        paymentSelect.value = value
        paymentSelect.dispatchEvent(new Event('change', {bubbles: true}))
      }

      changePayment('refunded')
      await changeShippingAddress('')
      changePayment('paid')
      await element.updateComplete

      expect(hasErrorStyle('paymentStatus')).toBe(false)
      expect(hasErrorStyle('shippingAddress')).toBe(true)
    })

    it('offers nothing to edit before the order is loaded', async () => {
      hold(services.backend.getOrder)
      await mount()

      await expect.element(select('Payment Status')).not.toBeInTheDocument()
      await expect.element(textbox('Shipping Address')).not.toBeInTheDocument()
    })
  })

  describe('saving', () => {
    it('shows saving, with the order, Back and Save disabled', async () => {
      await mountLoaded()
      await choose('Payment Status', 'Paid')
      const saving = hold(services.backend.saveOrder)

      await saveButton().click()

      await expect.element(saveButton()).toHaveAccessibleName('Saving...')
      await expect.element(saveButton()).toBeDisabled()
      await expect.element(backButton()).toBeDisabled()
      await expect.element(select('Payment Status')).toBeDisabled()
      await expect.element(select('Fulfillment Status')).toBeDisabled()
      await expect.element(textbox('Shipping Address')).toBeDisabled()
      saving.resolve(services.backend.saveOrder.mock.lastCall![0])
    })

    it.each([
      {id: '1', user: 'userId'},
      {id: '2', user: 'anotherUserId'},
    ])('saves the order with its user referenced by id: $id', async ({id, user}) => {
      const record = await mountLoaded({id, user, paymentStatus: 'unpaid'})

      await choose('Payment Status', 'Paid')
      await saveButton().click()

      expect(services.backend.saveOrder).toHaveBeenCalledExactlyOnceWith({...record, paymentStatus: 'paid'})
    })

    it('saves all changed fields', async () => {
      const record = await mountLoaded({paymentStatus: 'unpaid', shippingAddress: 'old address'})

      await choose('Payment Status', 'Paid')
      await changeShippingAddress('new address')
      await saveButton().click()

      expect(services.backend.saveOrder).toHaveBeenCalledExactlyOnceWith({...record, paymentStatus: 'paid', shippingAddress: 'new address'})
    })

    it('saves on Enter in a field', async () => {
      await mountLoaded()
      await changeShippingAddress('new address')

      await userEvent.keyboard('{Enter}')

      expect(services.backend.saveOrder).toHaveBeenCalledOnce()
    })

    it('tells the app the order is saved, as the server answered, and closes it', async () => {
      const record = await mountLoaded()
      services.backend.saveOrder.mockResolvedValue({...record, paymentStatus: 'paid', updatedDate: '2024-12-25T08:30:00.000Z'})
      const saved = vi.fn()
      services.orderEvents.onOrderSaved(({order}) => saved(order))

      await choose('Payment Status', 'Paid')
      await saveButton().click()

      await expect.poll(() => services.navigation.close).toHaveBeenCalledOnce()
      expect(saved).toHaveBeenCalledExactlyOnceWith({...record, paymentStatus: 'paid', updatedDate: '2024-12-25T08:30:00.000Z'})
    })

    it('shows the updated date of the saved order, kept open when closing it failed', async () => {
      const record = await mountLoaded()
      services.backend.saveOrder.mockResolvedValue({...record, paymentStatus: 'paid', updatedDate: '2024-12-25T08:30:00.000Z'})
      services.navigation.close.mockRejectedValue(new Error('Oj vej'))

      await choose('Payment Status', 'Paid')
      await saveButton().click()

      await expect.element(textbox('Updated Date')).toHaveValue('Dec 25, 2024, 8:30 AM')
    })

    it('notifies of an invalid saved order, keeping the changes', async () => {
      const record = await mountLoaded()
      services.backend.saveOrder.mockResolvedValue({...record, paymentStatus: 'paid', updatedDate: 'yesterday'})
      const saved = vi.fn()
      services.orderEvents.onOrderSaved(saved)

      await choose('Payment Status', 'Paid')
      await saveButton().click()

      await expect.poll(() => services.notifier.showError).toHaveBeenCalledExactlyOnceWith('Invalid order record: has invalid fields: updatedDate')
      expect(valueOf('paymentStatus')).toBe('paid')
      await expect.element(saveButton()).toBeEnabled()
      expect(saved).not.toHaveBeenCalled()
      expect(services.navigation.close).not.toHaveBeenCalled()
    })

    it.each(['Oj vej', 'Oj vavoj'])('notifies of a failure to save, keeping the changes: %s', async (message) => {
      await mountLoaded()
      const saved = vi.fn()
      services.orderEvents.onOrderSaved(saved)
      services.backend.saveOrder.mockRejectedValue(new ApiError(message))

      await choose('Payment Status', 'Paid')
      await saveButton().click()

      await expect.poll(() => services.notifier.showError).toHaveBeenCalledExactlyOnceWith(message)
      expect(valueOf('paymentStatus')).toBe('paid')
      await expect.element(saveButton()).toBeEnabled()
      await expect.element(backButton()).toBeEnabled()
      expect(saved).not.toHaveBeenCalled()
      expect(services.navigation.close).not.toHaveBeenCalled()
    })

    it.each(['Oj vej', 'Oj vavoj'])('notifies of a failure to close the saved order, keeping it open: %s', async (message) => {
      await mountLoaded()
      services.navigation.close.mockRejectedValue(new Error(message))

      await choose('Payment Status', 'Paid')
      await saveButton().click()

      await expect.poll(() => services.notifier.showError).toHaveBeenCalledExactlyOnceWith(message)
      expect(valueOf('paymentStatus')).toBe('paid')
      await expect.element(saveButton()).toBeDisabled()
      await expect.element(backButton()).toBeEnabled()
      await expect(leaveGuard()()).resolves.toBe(true)
      expect(services.notifier.confirm).not.toHaveBeenCalled()
    })

    it('leaves nothing to confirm on leaving the saved order', async () => {
      await mountLoaded()
      await choose('Payment Status', 'Paid')

      await saveButton().click()

      await expect(leaveGuard()()).resolves.toBe(true)
      expect(services.notifier.confirm).not.toHaveBeenCalled()
    })

    it('saves, but does not close an order removed while saving', async () => {
      await mountLoaded()
      await choose('Payment Status', 'Paid')
      const saving = hold(services.backend.saveOrder)
      await saveButton().click()

      element.remove()
      saving.resolve(services.backend.saveOrder.mock.lastCall![0])
      await settle()

      expect(services.backend.saveOrder).toHaveBeenCalledOnce()
      expect(services.navigation.close).not.toHaveBeenCalled()
    })

    it('saves nothing without changes', async () => {
      await mountLoaded()

      submit()
      await settle()

      expect(services.backend.saveOrder).not.toHaveBeenCalled()
      expect(services.navigation.close).not.toHaveBeenCalled()
    })

    it('saves nothing, once the changes are reverted', async () => {
      await mountLoaded({paymentStatus: 'unpaid'})
      await choose('Payment Status', 'Paid')
      await choose('Payment Status', 'Unpaid')

      submit()
      await settle()

      expect(services.backend.saveOrder).not.toHaveBeenCalled()
    })

    it('saves nothing with errors', async () => {
      await mountLoaded()
      await changeShippingAddress('')

      submit()
      await settle()

      expect(services.backend.saveOrder).not.toHaveBeenCalled()
      expect(services.navigation.close).not.toHaveBeenCalled()
      await expect.element(textbox('Shipping Address')).toHaveAccessibleDescription('Shipping address is required')
    })

    it('saves, once the errors are fixed', async () => {
      await mountLoaded()
      await changeShippingAddress('')
      await changeShippingAddress('Lit Blvd, 5')

      await saveButton().click()

      expect(services.backend.saveOrder).toHaveBeenCalledOnce()
    })

    it('saves once, while saving', async () => {
      await mountLoaded()
      await choose('Payment Status', 'Paid')
      const saving = hold(services.backend.saveOrder)
      await saveButton().click()

      submit()
      await settle()

      expect(services.backend.saveOrder).toHaveBeenCalledOnce()
      saving.resolve(services.backend.saveOrder.mock.lastCall![0])
    })

    it('saves nothing before the order is loaded', async () => {
      hold(services.backend.getOrder)
      await mount()

      submit()
      await settle()

      expect(services.backend.saveOrder).not.toHaveBeenCalled()
    })
  })

  describe('closing', () => {
    const question = ['Changes will be lost. Are you sure you want to close this order?', {variant: 'warning'}]

    it('closes an unchanged order without asking', async () => {
      await mountLoaded()

      await backButton().click()

      expect(services.notifier.confirm).not.toHaveBeenCalled()
      expect(services.navigation.close).toHaveBeenCalledOnce()
    })

    it('closes an order, which failed to load, without asking', async () => {
      services.backend.getOrder.mockRejectedValue(new ApiError('Oj vej'))
      await mount()
      await expect.element(alert()).toBeVisible()

      await backButton().click()

      expect(services.notifier.confirm).not.toHaveBeenCalled()
      expect(services.navigation.close).toHaveBeenCalledOnce()
    })

    it('keeps the changed order open with its changes, when closing is not confirmed', async () => {
      await mountLoaded({paymentStatus: 'unpaid'})
      await choose('Payment Status', 'Paid')
      services.notifier.confirm.mockResolvedValue(false)

      await backButton().click()

      expect(services.notifier.confirm).toHaveBeenCalledExactlyOnceWith(...question)
      expect(services.navigation.close).not.toHaveBeenCalled()
      expect(valueOf('paymentStatus')).toBe('paid')
      await expect.element(saveButton()).toBeEnabled()
    })

    it('discards the changes and closes, when closing is confirmed', async () => {
      await mountLoaded({paymentStatus: 'unpaid', shippingAddress: 'address'})
      await choose('Payment Status', 'Paid')
      await changeShippingAddress('')

      await backButton().click()

      expect(services.notifier.confirm).toHaveBeenCalledExactlyOnceWith(...question)
      expect(services.navigation.close).toHaveBeenCalledOnce()
      expect(valueOf('paymentStatus')).toBe('unpaid')
      await expect.element(textbox('Shipping Address')).toHaveValue('address')
      await expect.element(textbox('Shipping Address')).toHaveAccessibleDescription('')
      await expect.element(saveButton()).toBeDisabled()
    })

    it.each(['Oj vej', 'Oj vavoj'])('notifies of a failure to close: %s', async (message) => {
      await mountLoaded()
      services.navigation.close.mockRejectedValue(new Error(message))

      await backButton().click()

      await expect.poll(() => services.notifier.showError).toHaveBeenCalledExactlyOnceWith(message)
    })
  })

  describe('guarding leaving', () => {
    it('guards leaving while connected', async () => {
      const release = vi.fn()
      services.navigation.guardLeave.mockReturnValue(release)
      await mountLoaded()

      expect(services.navigation.guardLeave).toHaveBeenCalledOnce()
      element.remove()
      expect(release).toHaveBeenCalledOnce()
    })

    it('lets an unchanged order be left without asking', async () => {
      await mountLoaded()

      await expect(leaveGuard()()).resolves.toBe(true)
      expect(services.notifier.confirm).not.toHaveBeenCalled()
    })

    it('lets an order, which is not loaded yet, be left without asking', async () => {
      hold(services.backend.getOrder)
      await mount()

      await expect(leaveGuard()()).resolves.toBe(true)
      expect(services.notifier.confirm).not.toHaveBeenCalled()
    })

    it('asks before a changed order is left, keeping the changes when refused', async () => {
      await mountLoaded({paymentStatus: 'unpaid'})
      await choose('Payment Status', 'Paid')
      services.notifier.confirm.mockResolvedValue(false)

      await expect(leaveGuard()()).resolves.toBe(false)
      await element.updateComplete
      expect(valueOf('paymentStatus')).toBe('paid')
    })

    it('asks no more, once discarding the changes is confirmed', async () => {
      await mountLoaded({paymentStatus: 'unpaid'})
      await choose('Payment Status', 'Paid')

      await expect(leaveGuard()()).resolves.toBe(true)
      await expect(leaveGuard()()).resolves.toBe(true)
      expect(services.notifier.confirm).toHaveBeenCalledOnce()
    })
  })

  describe('disconnecting', () => {
    it('ignores the order, which arrives after the element is removed', async () => {
      const order = hold(services.backend.getOrder)
      await mount()

      element.remove()
      order.resolve(makeOrderRecord())
      await settle()

      expect(services.backend.getOrder.mock.calls[0][1]!.signal!.aborted).toBe(true)
      expect(services.backend.getUser).not.toHaveBeenCalled()
    })

    it('loads the order anew, once put back', async () => {
      hold(services.backend.getOrder)
      await mount()
      const container = element.parentElement!

      element.remove()
      container.append(element)

      await expect.element(heading()).toHaveTextContent('Order #1')
      expect(services.backend.getOrder).toHaveBeenCalledTimes(2)
    })
  })
})
