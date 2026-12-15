import {assert} from 'chai'
import {Atom, FunctionSpy} from '@borshch/utilities'
import {InputError} from '../errors/input-error.js'
import {assertCoreError, assertCoreErrorAsync} from '../errors/test-fixtures.js'
import {makeDisposableFacade} from './make-disposable-facade.js'

suite('make disposable facade', () => {
  const disposedError = {type: InputError, message: 'Facade is disposed', code: 'facade-disposed'}
  const makePresentation = () => Atom.of({value: 1}).view()

  test('pass calls through, before disposal', async () => {
    const facade = makeDisposableFacade({
      presentation: makePresentation(),
      sync: (a, b) => a + b,
      async: async (a) => a * 2,
    }, () => {})

    assert.equal(facade.sync(1, 2), 3)
    assert.equal(await facade.async(2), 4)
    assert.deepEqual(facade.presentation.get(), {value: 1})
    assert.equal(facade.presentation.get(({value}) => value), 1)
  })

  test('release once, when disposed', () => {
    const release = new FunctionSpy()

    makeDisposableFacade({presentation: makePresentation()}, release).dispose()

    assert.equal(release.callCount, 1)
  })

  test('reject calls after disposal, keeping sync and async kinds', async () => {
    const facade = makeDisposableFacade({presentation: makePresentation(), sync: () => {}, async: async () => {}}, () => {})
    facade.dispose()

    assertCoreError(() => facade.sync(), disposedError)
    await assertCoreErrorAsync(() => facade.async(), disposedError)
    assertCoreError(() => facade.presentation.get(), disposedError)
    assertCoreError(() => facade.presentation.subscribe(() => {}), disposedError)
    assertCoreError(() => facade.dispose(), disposedError)
  })
})
