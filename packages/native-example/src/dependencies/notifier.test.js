import {assert} from 'chai'
import {AppNotifier} from './notifier.js'

// Web Awesome isn't registered here: the dialog and toast are inert elements, and their events are dispatched by hand
suite('AppNotifier', () => {
  let container
  let notifier

  setup(() => {
    container = document.createElement('div')
    document.body.append(container)
    notifier = new AppNotifier(container)
  })

  teardown(() => container.remove())

  const dialog = () => container.querySelector('wa-dialog')
  const button = (label) => [...dialog().querySelectorAll('wa-button')].find((el) => el.textContent.trim() === label)
  // What wa-dialog dispatches when something requests it to close
  const hide = (source) => dialog().dispatchEvent(new CustomEvent('wa-hide', {detail: {source}}))

  suite('showNotification', () => {
    test('shows the message as a danger toast for an error', async () => {
      const calls = []
      const toast = document.createElement('wa-toast')
      toast.create = async (...args) => calls.push(args)
      container.append(toast)

      await notifier.showNotification({type: 'error', message: 'Oops'})

      assert.deepEqual(calls, [['Oops', {variant: 'danger'}]])
    })

    test('mounts a single toast stack into the container', async () => {
      const toast = document.createElement('wa-toast')
      toast.create = async () => {}
      container.append(toast)

      await notifier.showNotification({type: 'error', message: 'One'})
      await notifier.showNotification({type: 'error', message: 'Two'})

      assert.lengthOf(container.querySelectorAll('wa-toast'), 1)
    })
  })

  suite('confirm', () => {
    test('opens a dialog with the message', () => {
      notifier.confirm('Sure?', {type: 'warning'})

      assert.isTrue(dialog().hasAttribute('open'))
      assert.include(dialog().textContent, 'Sure?')
    })

    test('lets both buttons close the dialog', () => {
      notifier.confirm('Sure?', {type: 'warning'})

      assert.equal(button('Cancel').dataset.dialog, 'close')
      assert.equal(button('Confirm').dataset.dialog, 'close')
    })

    test('styles the confirm button by type', () => {
      notifier.confirm('Remove?', {type: 'danger'})
      assert.equal(button('Confirm').getAttribute('variant'), 'danger')
    })

    test('resolves true when closed by confirm', async () => {
      const answer = notifier.confirm('Sure?', {type: 'warning'})
      hide(button('Confirm'))
      assert.isTrue(await answer)
    })

    test('resolves false when closed by cancel', async () => {
      const answer = notifier.confirm('Sure?', {type: 'warning'})
      hide(button('Cancel'))
      assert.isFalse(await answer)
    })

    test('resolves false when dismissed', async () => {
      const answer = notifier.confirm('Sure?', {type: 'warning'})
      hide(dialog())
      assert.isFalse(await answer)
    })

    test('removes the dialog once hidden', () => {
      notifier.confirm('Sure?', {type: 'warning'})

      hide(dialog())
      dialog().dispatchEvent(new CustomEvent('wa-after-hide'))

      assert.isNull(dialog())
    })
  })
})
