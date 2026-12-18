import {constants} from 'node:fs'
import {copyFile, mkdir} from 'node:fs/promises'
import {join} from 'node:path'

const files = ['orders.json', 'users.json']

// The seed stays as it is: the backend works on a copy, made once, so its changes outlive restarts
export const prepareDataDirectory = async ({seedDirectory, dataDirectory}) => {
  await mkdir(dataDirectory, {recursive: true})
  for (const file of files)
    await copyFile(join(seedDirectory, file), join(dataDirectory, file), constants.COPYFILE_EXCL).catch((error) => {
      if (error.code !== 'EEXIST') throw error
    })
}
