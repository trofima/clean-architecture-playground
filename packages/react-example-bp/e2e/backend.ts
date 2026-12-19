import {copyFile, mkdir} from 'node:fs/promises'
import {join} from 'node:path'

const backendDirectory = join(import.meta.dirname, '../../dummy-backend')

export const restoreBackendData = async () => {
  const dataDirectory = join(backendDirectory, '.data')
  await mkdir(dataDirectory, {recursive: true})
  for (const file of ['orders.json', 'users.json'])
    await copyFile(join(backendDirectory, 'data', file), join(dataDirectory, file))
}
