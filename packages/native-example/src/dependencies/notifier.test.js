import {assert} from 'chai'
import {AppNotifier} from './notifier.js'

// Web Awesome isn't registered here: the toast is an inert element
suite('AppNotifier', () => {
  let container
  let notifier

  setup(() => {
    container = document.createElement('div')
    document.body.append(container)
    notifier = new AppNotifier(container)
  })

  teardown(() => container.remove())

  suite('notify', () => {
    test('shows the message as a danger toast for an error', async () => {
      const calls = []
      container.querySelector('wa-toast').create = async (...args) => calls.push(args)

      await notifier.notify({type: 'error', message: 'Oops'})

      assert.deepEqual(calls, [['Oops', {variant: 'danger'}]])
    })
  })
})
