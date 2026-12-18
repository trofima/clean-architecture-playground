import {assert} from 'chai'
import {readFile, readdir} from 'node:fs/promises'
import {join} from 'node:path'
import {JsonFile} from './json-file.js'
import {makeTemporaryDirectory, writeJson} from './test-fixtures.js'

suite('json file', () => {
  let directory, path
  setup(async () => {
    directory = await makeTemporaryDirectory()
    path = join(directory.path, 'data.json')
    await writeJson(path, [1])
  })
  teardown(() => directory.remove())

  test('read the file', async () => {
    assert.deepEqual(await new JsonFile(path).read(), [1])
  })

  test('read changes made to the file meanwhile', async () => {
    const file = new JsonFile(path)
    await file.read()
    await writeJson(path, [2])
    assert.deepEqual(await file.read(), [2])
  })

  test('write the change and return its result', async () => {
    const file = new JsonFile(path)
    const result = await file.change((data) => ({data: [...data, 2], result: 'done'}))
    assert.equal(result, 'done')
    assert.deepEqual(JSON.parse(await readFile(path, 'utf8')), [1, 2])
  })

  test('apply simultaneous changes one after another', async () => {
    const file = new JsonFile(path)
    await Promise.all([2, 3, 4].map((item) => file.change((data) => ({data: [...data, item]}))))
    assert.deepEqual(await file.read(), [1, 2, 3, 4])
  })

  test('keep applying changes after a failed one', async () => {
    const file = new JsonFile(path)
    const failure = file.change(() => {
      throw new Error('Oj vej')
    })
    const success = file.change((data) => ({data: [...data, 2]}))
    await failure.catch(() => {})
    await success
    assert.deepEqual(await file.read(), [1, 2])
  })

  test('leave no temporary files', async () => {
    await new JsonFile(path).change((data) => ({data}))
    assert.deepEqual(await readdir(directory.path), ['data.json'])
  })
})
