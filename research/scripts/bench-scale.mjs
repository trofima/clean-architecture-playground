import {mkdtempSync, rmSync, writeFileSync} from 'node:fs'
import {basename, join} from 'node:path'
import {benchmark, root} from './hyperfine.mjs'

const dir = mkdtempSync(join(root, 'packages/core/bench-scale-'))
try {
  const cases = [1000, 5000, 20000].map(n => {
    const file = 'scale-' + n + '.test.js'
    writeFileSync(join(dir, file), `
import {expect} from 'chai'
import {makeOrderManagement} from '../index.js'
import {OrderStoreMock, UserStoreMock, NavigatorMock, NotifierMock, PrompterMock} from '../test-fixtures.js'

describe('scale ${n}', () => {
  for (let i = 0; i < ${n}; i++) {
    it('case ' + i, () => {
      const app = makeOrderManagement({
        orderStore: new OrderStoreMock(),
        userStore: new UserStoreMock(),
        navigator: new NavigatorMock(),
        notifier: new NotifierMock(),
        prompter: new PrompterMock(),
      })
      const order = app.makeOrder()
      expect(order.presentation.get().status).to.equal(undefined)
      order.dispose()
    })
  }
})
`)
    return [n / 1000 + 'k', `cd packages/core && npx mocha --no-config --ui bdd ${basename(dir)}/${file}`]
  })
  benchmark('scale', cases)
} finally {
  rmSync(dir, {recursive: true})
}
