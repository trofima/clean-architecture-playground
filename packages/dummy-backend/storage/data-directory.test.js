import {assert} from 'chai'
import {mkdir, readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {prepareDataDirectory} from './data-directory.js'
import {makeTemporaryDirectory, writeJson} from './test-fixtures.js'

suite('data directory', () => {
  let directory, seedDirectory, dataDirectory
  setup(async () => {
    directory = await makeTemporaryDirectory()
    seedDirectory = join(directory.path, 'seed')
    dataDirectory = join(directory.path, 'data', 'nested')
    await mkdir(seedDirectory)
    await writeJson(join(seedDirectory, 'orders.json'), ['seed order'])
    await writeJson(join(seedDirectory, 'users.json'), ['seed user'])
  })
  teardown(() => directory.remove())

  const readData = async (file) => JSON.parse(await readFile(join(dataDirectory, file), 'utf8'))

  test('copy the seed', async () => {
    await prepareDataDirectory({seedDirectory, dataDirectory})
    assert.deepEqual(await readData('orders.json'), ['seed order'])
    assert.deepEqual(await readData('users.json'), ['seed user'])
  })

  test('restore both seed files on every start', async () => {
    await prepareDataDirectory({seedDirectory, dataDirectory})
    await writeJson(join(dataDirectory, 'orders.json'), ['changed order'])
    await writeJson(join(dataDirectory, 'users.json'), ['changed user'])

    await prepareDataDirectory({seedDirectory, dataDirectory})

    assert.deepEqual(await readData('orders.json'), ['seed order'])
    assert.deepEqual(await readData('users.json'), ['seed user'])
  })
})
