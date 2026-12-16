import {useIntegration} from '../common/integration.js'
import {presentOrder} from './presenter.js'
import {renderOrderDataView, renderOrderErrorView, renderOrderLoadingView, renderOrderShell} from './view.js'

const editableFields = ['paymentStatus', 'fulfillmentStatus', 'shippingAddress']

export class Order extends HTMLElement {
  connectedCallback() {
    if (!this.shadowRoot) this.attachShadow({mode: 'open'})
    this.shadowRoot.innerHTML = renderOrderShell()
    this.#renderedState = undefined

    const orderId = this.getAttribute('order-id')
    const {viewModel, controller} = useIntegration((id) => this.#makeIntegration(id), orderId)
    this.#controller = controller

    this.shadowRoot.querySelector('#back').addEventListener('click', () => this.#controller.close())
    this.shadowRoot.querySelector('#save').addEventListener('click', () => this.#controller.save())

    this.#unsubscribe = viewModel.subscribe((model) => this.#render(model))
  }

  disconnectedCallback() {
    this.#unsubscribe?.()
    this.#unsubscribe = undefined
  }

  #makeIntegration(id) {
    const order = this.orderManagement.makeOrder()

    const controller = {
      initialize: () => order.render(id),
      change: (name, value) => order.changeField(name, value),
      close: () => order.close(),
      save: () => order.save(),
    }

    return {
      controller,
      presentation: order.presentation,
      present: presentOrder,
      dispose: () => order.dispose(),
    }
  }

  #render(viewModel) {
    const backButton = this.shadowRoot.querySelector('#back')
    backButton.textContent = `← ${viewModel.backButton.label}`
    backButton.disabled = viewModel.backButton.disabled

    const saveButton = this.shadowRoot.querySelector('#save')
    saveButton.textContent = viewModel.saveButton.label
    saveButton.disabled = viewModel.saveButton.disabled

    const content = this.shadowRoot.querySelector('#order-content')

    if (viewModel.state === 'loading') {
      if (this.#renderedState !== 'loading') {
        content.innerHTML = renderOrderLoadingView()
        this.#renderedState = 'loading'
      }
      return
    }

    if (viewModel.state === 'error') {
      content.innerHTML = renderOrderErrorView(viewModel.error)
      this.#renderedState = 'error'
      return
    }

    if (this.#renderedState !== 'content') {
      content.innerHTML = renderOrderDataView(viewModel.data)
      this.#bindFormInputs()
      this.#renderedState = 'content'
    }

    this.#syncForm(viewModel)
  }

  #bindFormInputs() {
    this.shadowRoot.querySelectorAll('select[data-editable]').forEach((select) => {
      select.addEventListener('change', ({currentTarget: {name, value}}) => {
        this.#controller.change(name, value)
      })
    })
    this.shadowRoot.querySelectorAll('input[data-editable]').forEach((input) => {
      input.addEventListener('input', ({currentTarget: {name, value}}) => {
        this.#controller.change(name, value)
      })
    })
  }

  #syncForm(viewModel) {
    editableFields.forEach((fieldName) => {
      const field = this.shadowRoot.querySelector(`[name="${fieldName}"]`)
      if (!field) return

      const fieldValue = viewModel.data[fieldName] ?? ''
      if (field.value !== fieldValue) field.value = fieldValue
      field.disabled = viewModel.disabled

      const fieldError = viewModel.fieldErrors[fieldName]
      field.classList.toggle('invalid', Boolean(fieldError))

      const errorNode = this.shadowRoot.querySelector(`[data-error-for="${fieldName}"]`)
      if (!errorNode) return
      errorNode.hidden = !fieldError
      errorNode.textContent = fieldError ? fieldError.message : ''
    })
  }

  #controller
  #unsubscribe
  #renderedState
}

customElements.define('app-order', Order)

export default Order
