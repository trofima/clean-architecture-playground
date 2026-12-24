import {assert} from 'chai'
import {LitElement, html} from 'lit'
import {FacadeController} from './facade-controller.js'

// A real Lit element wired to a facade the way the app's elements are
class FacadeHost extends LitElement {
  static properties = {
    management: {attribute: false},
  }

  render() {
    return html`<p>${this.facadeController.viewModel.label}</p>`
  }

  facadeController = new FacadeController(this, {
    make: () => this.management.make(),
    present: ({count}) => ({label: `Count: ${count}`}),
    control: (facade) => this.management.control(facade),
  })
}

customElements.define('facade-host', FacadeHost)

suite('facade controller', () => {
  teardown(() => document.body.replaceChildren())

  test('make the facade and its controller once connected, and initialize the controller', async () => {
    const {management, facade, viewController} = makeManagement()

    await mount(management)

    assert.deepEqual(management.calls, ['make', 'control'])
    assert.equal(management.controlled, facade)
    assert.equal(viewController.initializations, 1)
  })

  test('render the presented facade presentation', async () => {
    const {management} = makeManagement({count: 1})

    const host = await mount(management)

    assert.equal(textOf(host), 'Count: 1')
  })

  test('re-render on presentation changes', async () => {
    const {management, facade} = makeManagement({count: 1})
    const host = await mount(management)

    facade.emit({count: 2})
    await host.updateComplete

    assert.equal(textOf(host), 'Count: 2')
  })

  test('expose the controller to the host', async () => {
    const {management, viewController} = makeManagement()

    const host = await mount(management)

    assert.equal(host.facadeController.controller, viewController)
  })

  test('show the new facade’s current presentation when the same host reconnects', async () => {
    const first = makeManagement({count: 1})
    const second = makeManagement({count: 2})
    const host = await mount(first.management)
    host.remove()
    first.management.make = () => second.facade

    document.body.append(host)
    await host.updateComplete

    assert.equal(textOf(host), 'Count: 2')
    assert.equal(first.facade.subscriberCount(), 0)
    assert.equal(second.facade.subscriberCount(), 1)
  })

  test('unsubscribe from and dispose the facade once disconnected', async () => {
    const {management, facade} = makeManagement({count: 1})
    const host = await mount(management)

    host.remove()
    facade.emit({count: 2})
    await host.updateComplete

    assert.equal(facade.subscriberCount(), 0)
    assert.isTrue(facade.disposed)
    assert.equal(textOf(host), 'Count: 1')
  })
})

const mount = async (management) => {
  const host = document.createElement('facade-host')
  host.management = management
  document.body.append(host)
  await host.updateComplete
  return host
}

const textOf = (host) => host.shadowRoot.querySelector('p').textContent

const makeManagement = (initialPresentation = {count: 0}) => {
  const facade = makeFakeFacade(initialPresentation)
  const viewController = {
    initializations: 0,
    initialize() {
      this.initializations++
    },
  }

  const management = {
    calls: [],
    controlled: undefined,
    make() {
      this.calls.push('make')
      return facade
    },
    control(controlled) {
      this.calls.push('control')
      this.controlled = controlled
      return viewController
    },
  }

  return {management, facade, viewController}
}

const makeFakeFacade = (initial) => {
  let value = initial
  const subscribers = new Set()

  return {
    disposed: false,
    presentation: {
      get: () => value,
      subscribe: (subscriber) => {
        subscribers.add(subscriber)
        return () => subscribers.delete(subscriber)
      },
    },
    dispose() {
      this.disposed = true
    },
    emit: (next) => {
      value = next
      subscribers.forEach((subscriber) => subscriber(value))
    },
    subscriberCount: () => subscribers.size,
  }
}
