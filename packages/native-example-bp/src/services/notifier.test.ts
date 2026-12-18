import {beforeEach, describe, expect, it} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {html} from 'lit'
import type {AppNotifier} from './notifier.js'
import './notifier.js'

describe('<app-notifier>', () => {
  let notifier: AppNotifier

  beforeEach(async () => {
    const {container} = page.render(html`<app-notifier></app-notifier>`)
    notifier = container.querySelector('app-notifier')!
    await notifier.updateComplete
  })

  const dialog = () => page.getByRole('dialog', {name: 'Please confirm'})
  // The question and buttons are slotted into the dialog: they are found on the page, not inside its shadow <dialog>
  const confirmButton = () => page.getByRole('button', {name: 'Confirm'})
  const cancelButton = () => page.getByRole('button', {name: 'Cancel'})
  const question = (text: string) => page.getByText(text)
  // Focus stays inside the notifier's shadow root, retargeted to the notifier for the document
  const confirmFocused = () => notifier.shadowRoot!.activeElement?.hasAttribute('data-confirm') ?? false

  describe('errors', () => {
    it('pops up the message as a danger toast', async () => {
      await notifier.showError('Oj vej')

      const toast = page.getByText('Oj vej')
      await expect.element(toast).toBeVisible()
      expect(notifier.shadowRoot!.querySelector('wa-toast-item')!.getAttribute('variant')).toBe('danger')
    })
  })

  describe('confirmations', () => {
    it('ask the question in a dialog', async () => {
      void notifier.confirm('Sure?', {variant: 'warning'})

      await expect.element(dialog()).toBeVisible()
      await expect.element(question('Sure?')).toBeVisible()
    })

    it('style the confirm button by the variant and focus it', async () => {
      void notifier.confirm('Remove?', {variant: 'danger'})

      await expect.poll(confirmFocused).toBe(true)
      expect(notifier.shadowRoot!.querySelector('wa-button[data-confirm]')!.getAttribute('variant')).toBe('danger')
    })

    it('resolve true, when confirmed', async () => {
      const answer = notifier.confirm('Sure?', {variant: 'warning'})

      await confirmButton().click()

      await expect(answer).resolves.toBe(true)
      await expect.element(dialog()).not.toBeInTheDocument()
    })

    it('resolve false, when cancelled', async () => {
      const answer = notifier.confirm('Sure?', {variant: 'warning'})

      await cancelButton().click()

      await expect(answer).resolves.toBe(false)
      await expect.element(dialog()).not.toBeInTheDocument()
    })

    it('resolve false, when dismissed with Escape', async () => {
      const answer = notifier.confirm('Sure?', {variant: 'warning'})
      await expect.poll(confirmFocused).toBe(true)

      await userEvent.keyboard('{Escape}')

      await expect(answer).resolves.toBe(false)
    })

    it('ask questions one at a time, in order', async () => {
      const first = notifier.confirm('First?', {variant: 'danger'})
      const second = notifier.confirm('Second?', {variant: 'warning'})
      await expect.element(question('First?')).toBeVisible()

      await cancelButton().click()
      await expect(first).resolves.toBe(false)

      await expect.element(question('Second?')).toBeVisible()
      await expect.element(question('First?')).not.toBeInTheDocument()
      await expect.poll(() => notifier.shadowRoot!.querySelector('wa-button[data-confirm]')!.getAttribute('variant')).toBe('warning')
      await confirmButton().click()
      await expect(second).resolves.toBe(true)
    })
  })
})
