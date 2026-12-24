import {flushSync, mount, unmount} from 'svelte'
import {afterAll, afterEach, expect, test, vi} from 'vitest'
import {AppNotifier} from '../dependencies/notifier.svelte.js'
import {AppPrompter} from '../dependencies/prompter.svelte.js'
import ConfirmationDialog from './ConfirmationDialog.svelte'
import Notifications from './Notifications.svelte'

vi.hoisted(() => {
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), {matches: false}))
})

// Supply the dialog and animation APIs Flowbite uses in jsdom.
HTMLDialogElement.prototype.showModal = function () { this.open = true }
HTMLDialogElement.prototype.close = function () { this.open = false }
Element.prototype.animate = () => {
  const animation = {cancel() {}}
  queueMicrotask(() => animation.onfinish?.())
  return animation
}

afterAll(() => {
  vi.unstubAllGlobals()
  delete HTMLDialogElement.prototype.showModal
  delete HTMLDialogElement.prototype.close
  delete Element.prototype.animate
})

let host
afterEach(async () => {
  if (host) await unmount(host)
  host = undefined
  vi.useRealTimers()
})

test.each([
  ['Confirm', true],
  ['Cancel', false],
  ['Escape', false],
])('passes the %s decision back to the prompter', async (label, decision) => {
  const prompter = new AppPrompter()
  const answer = prompter.confirm('Remove this order?', {type: 'danger'})
  host = mount(ConfirmationDialog, {target: document.body, props: {prompter}, intro: false})
  flushSync()

  const dialog = document.querySelector('[role="alertdialog"]')
  expect(dialog.textContent).toContain('Remove this order?')
  if (label === 'Escape')
    dialog.dispatchEvent(new Event('cancel', {cancelable: true}))
  else {
    const button = [...dialog.querySelectorAll('button')].find(button => button.textContent.trim() === label)
    button.click()
  }
  await expect(answer).resolves.toBe(decision)
  expect(prompter.confirmation).toBeUndefined()
})

test('dismisses the error in the notifier when the toast is closed', async () => {
  vi.useFakeTimers()
  const notifier = new AppNotifier()
  await notifier.notify({type: 'error', message: 'Save failed'})
  host = mount(Notifications, {target: document.body, props: {notifier}, intro: false})
  flushSync()

  const toast = document.querySelector('[role="alert"]')
  expect(toast.textContent).toContain('Save failed')
  toast.querySelector('[aria-label="Dismiss"]').click()
  flushSync()
  expect(notifier.notifications).toEqual([])
})
