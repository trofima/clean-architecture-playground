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
      container.querySelector('wa-toast').create = async (...args) => calls.push(args)

      await notifier.showNotification({type: 'error', message: 'Oops'})

      assert.deepEqual(calls, [['Oops', {variant: 'danger'}]])
    })
  })

  suite('confirm', () => {
    test('opens the dialog with the message', () => {
      notifier.confirm('Sure?', {type: 'warning'})

      assert.isTrue(dialog().open)
      assert.include(dialog().textContent, 'Sure?')
    })

    test('lets both buttons close the dialog', () => {
      assert.equal(button('Cancel').dataset.dialog, 'close')
      assert.equal(button('Confirm').dataset.dialog, 'close')
    })

    test('focus the confirm button', () => {
      assert.isTrue(button('Confirm').hasAttribute('autofocus'))
    })

    test('styles the confirm button by type', () => {
      notifier.confirm('Remove?', {type: 'danger'})
      assert.equal(button('Confirm').variant, 'danger')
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

    test('asks again with the next message', async () => {
      const first = notifier.confirm('First?', {type: 'danger'})
      hide(button('Cancel'))
      await first

      const second = notifier.confirm('Second?', {type: 'warning'})
      assert.include(dialog().textContent, 'Second?')
      assert.notInclude(dialog().textContent, 'First?')
      assert.equal(button('Confirm').variant, 'warning')
      hide(button('Confirm'))
      assert.isTrue(await second)
    })
  })
})
