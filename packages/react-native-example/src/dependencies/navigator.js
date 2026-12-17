import {createNavigationContainerRef} from '@react-navigation/native'

export const navigationRef = createNavigationContainerRef()

export class AppNavigator {
  constructor(ref = navigationRef) {
    this.#ref = ref
  }

  async openOrder(id) {
    if (!this.#ref.isReady()) return
    this.#ref.navigate('/order', {id})
  }

  async close() {
    if (!this.#ref.isReady()) return
    if (this.#ref.canGoBack()) {
      this.#closingProgrammatically = true
      this.#ref.goBack()
    } else this.#ref.navigate('/')
  }

  consumeProgrammaticClose() {
    if (!this.#closingProgrammatically) return false
    this.#closingProgrammatically = false
    return true
  }

  #ref
  #closingProgrammatically = false
}

export const appNavigator = new AppNavigator()
