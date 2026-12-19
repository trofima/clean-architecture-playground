import {setupWorker} from 'msw/browser'
import {handlers} from './backend.ts'

export const network = setupWorker(...handlers)
