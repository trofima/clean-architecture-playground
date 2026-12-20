import {assert} from 'chai'
import {AppPrompter} from './prompter.js'

// Web Awesome isn't registered here: the dialog is an inert element, and its events are dispatched by hand
suite('AppPrompter', () => {
  let container
  let prompter

  setup(() => {
    container = document.createElement('div')
    document.body.append(container)
    prompter = new AppPrompter(container)
  })

  teardown(() => container.remove())

  const dialog = () => container.querySelector('wa-dialog')
  const button = (label) => [...dialog().querySelectorAll('wa-button')].find((el) => el.textContent.trim() === label)
  // What wa-dialog dispatches when something requests it to close
  const hide = (source) => dialog().dispatchEvent(new CustomEvent('wa-hide', {detail: {source}}))

  suite('confirm', () => {
    test('opens the dialog with the message', () => {
      prompter.confirm('Sure?', {type: 'warning'})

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
      prompter.confirm('Remove?', {type: 'danger'})
      assert.equal(button('Confirm').variant, 'danger')
    })

    test('resolves true when closed by confirm', async () => {
      const answer = prompter.confirm('Sure?', {type: 'warning'})
      hide(button('Confirm'))
      assert.isTrue(await answer)
    })

    test('resolves false when closed by cancel', async () => {
      const answer = prompter.confirm('Sure?', {type: 'warning'})
      hide(button('Cancel'))
      assert.isFalse(await answer)
    })

    test('resolves false when dismissed', async () => {
      const answer = prompter.confirm('Sure?', {type: 'warning'})
      hide(dialog())
      assert.isFalse(await answer)
    })

    test('asks again with the next message', async () => {
      const first = prompter.confirm('First?', {type: 'danger'})
      hide(button('Cancel'))
      await first

      const second = prompter.confirm('Second?', {type: 'warning'})
      assert.include(dialog().textContent, 'Second?')
      assert.notInclude(dialog().textContent, 'First?')
      assert.equal(button('Confirm').variant, 'warning')
      hide(button('Confirm'))
      assert.isTrue(await second)
    })
  })
})
