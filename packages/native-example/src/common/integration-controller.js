import {signal} from '@lit-labs/signals'
import {useIntegration} from './integration.js'

// Connects a core integration to a Lit host for the host's connected lifetime.
// The view model lives in a signal, so a SignalWatcher host re-renders whenever the core presentation changes
export class IntegrationController {
  constructor(host, makeIntegration) {
    this.#makeIntegration = makeIntegration
    host.addController(this)
  }

  get viewModel() {
    return this.#viewModel.get()
  }

  get controller() {
    return this.#controller
  }

  hostConnected() {
    const {viewModel, controller} = useIntegration(this.#makeIntegration)
    this.#controller = controller
    this.#unsubscribe = viewModel.subscribe((model) => this.#viewModel.set(model))
  }

  hostDisconnected() {
    this.#unsubscribe?.()
    this.#unsubscribe = undefined
  }

  #makeIntegration
  #controller
  #unsubscribe
  #viewModel = signal(undefined)
}
