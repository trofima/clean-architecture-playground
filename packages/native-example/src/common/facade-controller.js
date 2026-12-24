// Lit reactive controller that owns a core facade for the host's connected lifetime:
// made on connect (when the host's properties are set), disposed on disconnect.
// Each presentation change is presented into a view model and requests a host update;
// `control` makes the controller that adapts the view's input to the facade
export class FacadeController {
  constructor(host, {make, present, control}) {
    this.#host = host
    this.#make = make
    this.#present = present
    this.#control = control
    host.addController(this)
  }

  get viewModel() {
    return this.#viewModel
  }

  get controller() {
    return this.#controller
  }

  hostConnected() {
    this.#facade = this.#make()
    const {presentation} = this.#facade
    this.#viewModel = this.#present(presentation.get())
    this.#unsubscribe = presentation.subscribe((model) => {
      this.#viewModel = this.#present(model)
      this.#host.requestUpdate()
    })
    this.#controller = this.#control(this.#facade)
    this.#controller.initialize()
    // Reconnecting a Lit host does not schedule another initial render.
    this.#host.requestUpdate()
  }

  hostDisconnected() {
    this.#unsubscribe()
    this.#facade.dispose()
  }

  #host
  #make
  #present
  #control
  #facade
  #controller
  #viewModel
  #unsubscribe
}
