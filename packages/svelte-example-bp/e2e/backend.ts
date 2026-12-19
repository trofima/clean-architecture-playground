import {copyFile, mkdir} from 'node:fs/promises'
import {join} from 'node:path'

const backendDirectory = join(import.meta.dirname, '../../dummy-backend')

// The dummy backend works on a copy of its seed, in .data: each test starts from the seed again
export const restoreBackendData = async () => {
  const dataDirectory = join(backendDirectory, '.data')
  await mkdir(dataDirectory, {recursive: true})
  for (const file of ['orders.json', 'users.json'])
    await copyFile(join(backendDirectory, 'data', file), join(dataDirectory, file))
}
