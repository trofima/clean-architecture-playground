import {copyFile, mkdir} from 'node:fs/promises'
import {join} from 'node:path'

const files = ['orders.json', 'users.json']

export const prepareDataDirectory = async ({seedDirectory, dataDirectory}) => {
  await mkdir(dataDirectory, {recursive: true})
  for (const file of files)
    await copyFile(join(seedDirectory, file), join(dataDirectory, file))
}
