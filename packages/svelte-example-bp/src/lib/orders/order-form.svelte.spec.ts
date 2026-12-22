import {http, HttpResponse} from 'msw'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {backend} from '../../mocks/backend.ts'
import {network} from '../../mocks/browser.ts'
import {makeOrderRecord, makeUser} from '../../mocks/data.ts'
import {deferred} from '../../test/deferred.ts'
import {holdResponse} from '../../test/network.ts'
import type {Order} from '../api/schemas.ts'
import {Confirmation} from '../notifications/confirmation.svelte.ts'
import {Toasts} from '../notifications/toasts.svelte.ts'
import {OrderForm} from './order-form.svelte.ts'

const user = makeUser()
const order: Order = {...makeOrderRecord(), user}

const makeForm = (options: {close?: () => Promise<void>} = {}) => {
  const close = vi.fn(options.close ?? (async () => {}))
  const toasts = new Toasts()
  const confirmation = new Confirmation()
  const onSaved = vi.fn()
  const form = new OrderForm(order, {toasts, confirmation, onSaved, close})
  return {form, toasts, confirmation, onSaved, close}
}

const changedForm = (options?: Parameters<typeof makeForm>[0]) => {
  const made = makeForm(options)
  made.form.change('shippingAddress', 'Ukraine, Lviv, Rynok Sq, 1')
  return made
}

// What the backend got
const putBodies = () => {
  const bodies: unknown[] = []
  network.events.on('request:start', async ({request}) => {
    if (request.method === 'PUT') bodies.push(await request.clone().json())
  })
  return bodies
}

const messages = (toasts: Toasts) => toasts.items.map(({message}) => message)

const savedDate = '2024-03-04T05:06:00.000Z'

// The backend saves the order, answering with its updated date
const answerSaved = (answer: (sent: object) => object = (sent) => ({...sent, updatedDate: savedDate})) =>
  network.use(http.put('*/api/orders/:id', async ({request}) => HttpResponse.json(answer(await request.json() as object))))

afterEach(() => network.events.removeAllListeners())

describe('order form', () => {
  it('starts with the order\'s editable fields, unchanged', () => {
    const {form} = makeForm()
    expect(form.values).toEqual({paymentStatus: 'unpaid', fulfillmentStatus: 'pending', shippingAddress: order.shippingAddress})
    expect(form).toMatchObject({errors: {}, hasChanges: false, canSave: false, saving: false, order})
  })

  describe('changing a field', () => {
    it('changes its value, keeping the rest of the order', () => {
      const {form} = makeForm()

      form.change('paymentStatus', 'paid')

      expect(form.values.paymentStatus).toBe('paid')
      expect(form.order).toEqual({...order, paymentStatus: 'paid'})
      expect(form.hasChanges).toBe(true)
    })

    it.each([
      ['paymentStatus', 'paid'],
      ['fulfillmentStatus', 'fulfilled'],
      ['shippingAddress', 'Ukraine, Odesa, Derybasivska St, 5'],
    ] as const)('lets the order be saved, with a valid value: %s = %j', (field, value) => {
      const {form} = makeForm()
      form.change(field, value)
      expect(form).toMatchObject({errors: {}, canSave: true})
    })

    it.each([
      ['paymentStatus', 'refunded', 'Payment status must be one of: paid, unpaid'],
      ['fulfillmentStatus', 'shipped', 'Fulfillment status must be one of: pending, fulfilled'],
      ['shippingAddress', '', 'Shipping address is required'],
      ['shippingAddress', '  ', 'Shipping address is required'],
    ] as const)('tells how an invalid value breaks its rule, not letting the order be saved: %s = %j', (field, value, error) => {
      const {form} = makeForm()
      form.change(field, value as never)
      expect(form.errors).toEqual({[field]: error})
      expect(form.canSave).toBe(false)
    })

    it('drops the error of a field once fixed, keeping the errors of others', () => {
      const {form} = makeForm()
      form.change('paymentStatus', 'refunded' as never)
      form.change('shippingAddress', '')

      form.change('shippingAddress', 'Kyiv')

      expect(form.errors).toEqual({paymentStatus: 'Payment status must be one of: paid, unpaid'})
    })

    it('leaves nothing to save, once the changes are reverted', () => {
      const {form} = makeForm()
      form.change('paymentStatus', 'paid')
      form.change('paymentStatus', 'unpaid')
      expect(form).toMatchObject({hasChanges: false, canSave: false})
    })
  })

  describe('confirming to discard changes', () => {
    it('lets an unchanged order go without asking', async () => {
      const {form, confirmation} = makeForm()
      expect(await form.confirmDiscard()).toBe(true)
      expect(confirmation.pending).toBeUndefined()
    })

    it('asks before losing changes, as a warning', () => {
      const {form, confirmation} = changedForm()
      void form.confirmDiscard()
      expect(confirmation.pending).toEqual({
        message: 'Changes will be lost. Are you sure you want to close this order?',
        type: 'warning',
      })
    })

    it('keeps the changes, when not confirmed', async () => {
      const {form, confirmation} = changedForm()
      const confirming = form.confirmDiscard()
      confirmation.answer(false)

      expect(await confirming).toBe(false)
      expect(form.values.shippingAddress).toBe('Ukraine, Lviv, Rynok Sq, 1')
    })

    it('discards the changes and their errors when confirmed, asking no more', async () => {
      const {form, confirmation} = changedForm()
      form.change('paymentStatus', 'refunded' as never)
      const confirming = form.confirmDiscard()
      confirmation.answer(true)

      expect(await confirming).toBe(true)
      expect(form).toMatchObject({order, errors: {}, hasChanges: false})
      expect(await form.confirmDiscard()).toBe(true)
      expect(confirmation.pending).toBeUndefined()
    })
  })

  describe('closing', () => {
    it('leaves an unchanged order', async () => {
      const {form, close} = makeForm()
      await form.close()
      expect(close).toHaveBeenCalledOnce()
    })

    it('stays, when losing changes is not confirmed', async () => {
      const {form, close, confirmation} = changedForm()
      const closing = form.close()
      confirmation.answer(false)
      await closing
      expect(close).not.toHaveBeenCalled()
    })

    it('leaves, when losing changes is confirmed', async () => {
      const {form, close, confirmation} = changedForm()
      const closing = form.close()
      confirmation.answer(true)
      await closing
      expect(close).toHaveBeenCalledOnce()
    })

    it('notifies why it could not leave', async () => {
      const {form, toasts} = makeForm({close: () => Promise.reject(new Error('Failed to fetch dynamically imported module'))})
      await form.close()
      expect(messages(toasts)).toEqual(['Failed to fetch dynamically imported module'])
    })
  })

  describe('saving', () => {
    it('saves the order with its changes, its user referenced by id', async () => {
      backend.seed({orders: [makeOrderRecord()], users: [user]})
      const bodies = putBodies()
      const {form} = changedForm()
      form.change('fulfillmentStatus', 'fulfilled')

      await form.save()

      expect(bodies).toEqual([{...makeOrderRecord(), fulfillmentStatus: 'fulfilled', shippingAddress: 'Ukraine, Lviv, Rynok Sq, 1'}])
    })

    it('is saving until the order is closed, not letting it be changed or saved', async () => {
      const release = holdResponse(network, 'put', '*/api/orders/:id')
      const closed = deferred()
      const {form} = changedForm({close: () => closed.promise})

      const saving = form.save()
      expect(form).toMatchObject({saving: true, canSave: false})
      form.change('shippingAddress', 'Elsewhere')
      expect(form.values.shippingAddress).toBe('Ukraine, Lviv, Rynok Sq, 1')
      release()
      await expect.poll(() => form.hasChanges).toBe(false)
      expect(form.saving).toBe(true)
      closed.resolve()
      await saving
    })

    it('tells the order is saved, then closes it', async () => {
      answerSaved()
      const {form, onSaved, close} = changedForm()

      await form.save()

      expect(onSaved).toHaveBeenCalledExactlyOnceWith({...makeOrderRecord(), shippingAddress: 'Ukraine, Lviv, Rynok Sq, 1', updatedDate: savedDate})
      expect(close).toHaveBeenCalledOnce()
      expect(onSaved.mock.invocationCallOrder[0]).toBeLessThan(close.mock.invocationCallOrder[0]!)
    })

    it('takes the order as saved, its updated date included', async () => {
      answerSaved()
      const {form} = changedForm()

      await form.save()

      expect(form.order).toEqual({...order, shippingAddress: 'Ukraine, Lviv, Rynok Sq, 1', updatedDate: savedDate})
    })

    it('leaves nothing to confirm when closing the saved order', async () => {
      const {form, confirmation} = changedForm()
      await form.save()
      expect(await form.confirmDiscard()).toBe(true)
      expect(confirmation.pending).toBeUndefined()
    })

    it('notifies why it could not save, keeping the changes for editing', async () => {
      network.use(http.put('*/api/orders/:id', () => HttpResponse.json({message: 'Oj vej', code: 'oj-vej'}, {status: 500})))
      const {form, toasts, onSaved, close} = changedForm()

      await form.save()

      expect(messages(toasts)).toEqual(['Oj vej'])
      expect(form).toMatchObject({saving: false, hasChanges: true, canSave: true})
      expect(onSaved).not.toHaveBeenCalled()
      expect(close).not.toHaveBeenCalled()
    })

    it('notifies an invalid saved order, keeping the changes for editing', async () => {
      answerSaved((sent) => ({...sent, updatedDate: 'yesterday'}))
      const {form, toasts, onSaved, close} = changedForm()

      await form.save()

      expect(messages(toasts)).toEqual(['Invalid order record: has invalid fields: updatedDate'])
      expect(form).toMatchObject({saving: false, hasChanges: true, canSave: true})
      expect(onSaved).not.toHaveBeenCalled()
      expect(close).not.toHaveBeenCalled()
    })

    it('keeps the saved order open for editing, notifying why it could not close it', async () => {
      const {form, toasts, onSaved} = changedForm({close: () => Promise.reject(new Error('Navigation failed'))})

      await form.save()

      expect(onSaved).toHaveBeenCalledOnce()
      expect(messages(toasts)).toEqual(['Navigation failed'])
      expect(form).toMatchObject({saving: false, hasChanges: false})
    })

    it('saves, but does not close an order left while saving', async () => {
      const release = holdResponse(network, 'put', '*/api/orders/:id')
      const {form, onSaved, close} = changedForm()

      const saving = form.save()
      form.dispose()
      release()
      await saving

      expect(onSaved).toHaveBeenCalledOnce()
      expect(close).not.toHaveBeenCalled()
    })

    it.each([
      ['without changes', () => makeForm()],
      ['with field errors', () => {
        const made = changedForm()
        made.form.change('shippingAddress', ' ')
        return made
      }],
    ])('does nothing %s', async (_, make) => {
      const bodies = putBodies()
      const {form, onSaved} = make()

      await form.save()

      expect(bodies).toEqual([])
      expect(onSaved).not.toHaveBeenCalled()
    })

    it('saves once fixed', async () => {
      const {form, onSaved} = changedForm()
      form.change('shippingAddress', '')
      form.change('shippingAddress', 'Kharkiv')

      await form.save()

      expect(onSaved).toHaveBeenCalledOnce()
    })

    it('does nothing while saving', async () => {
      const release = holdResponse(network, 'put', '*/api/orders/:id')
      const bodies = putBodies()
      const {form} = changedForm()

      const saving = form.save()
      await form.save()
      release()
      await saving

      expect(bodies).toHaveLength(1)
    })
  })
})
