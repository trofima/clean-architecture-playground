import {InputError} from '../errors/input-error.js'

export const makeDisposableFacade = ({presentation, ...useCases}, release) => {
  let disposed = false
  const guard = (fn) => fn instanceof AsyncFunction
    ? async (...args) => {
      assertNotDisposed(disposed)
      return fn(...args)
    }
    : (...args) => {
      assertNotDisposed(disposed)
      return fn(...args)
    }

  return {
    presentation: {
      get: guard(presentation.get),
      subscribe: guard(presentation.subscribe),
      unsubscribe: presentation.unsubscribe,
    },
    ...Object.fromEntries(Object.entries(useCases).map(([name, useCase]) => [name, guard(useCase)])),
    dispose: guard(() => {
      disposed = true
      release()
    }),
  }
}

const AsyncFunction = (async () => {}).constructor

const assertNotDisposed = (disposed) => {
  if (disposed) throw new InputError('Facade is disposed', {code: 'facade-disposed'})
}
