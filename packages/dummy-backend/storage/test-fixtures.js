import {mkdtemp, rm, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

export const makeTemporaryDirectory = async () => {
  const path = await mkdtemp(join(tmpdir(), 'dummy-backend-'))
  return {path, remove: () => rm(path, {recursive: true, force: true})}
}

export const writeJson = (path, data) => writeFile(path, JSON.stringify(data))
