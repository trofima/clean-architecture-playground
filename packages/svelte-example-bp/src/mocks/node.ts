import {setupServer} from 'msw/node'
import {handlers} from './backend.ts'

export const network = setupServer(...handlers)
