import {createNavigationContainerRef} from '@react-navigation/native'

export const navigationRef = createNavigationContainerRef()

const parseQuery = (rawQuery) => {
  if (!rawQuery) return {}
  return rawQuery.split('&').reduce((acc, entry) => {
    if (!entry) return acc
    const [key, value = ''] = entry.split('=')
    return {
      ...acc,
      [decodeURIComponent(key)]: decodeURIComponent(value),
    }
  }, {})
}

export const parseRoute = (url) => {
  const [pathname = '/', rawQuery = ''] = url.split('?')
  return {
    pathname: pathname || '/',
    query: parseQuery(rawQuery),
  }
}

export class AppNavigator {
  constructor(ref = navigationRef) {
    this.#ref = ref
  }

  async open(url) {
    if (!this.#ref.isReady()) return
    const {pathname, query} = parseRoute(url)
    this.#ref.navigate(pathname, query)
  }

  async openModal(url) {
    await this.open(url)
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
