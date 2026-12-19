import {createContext} from 'svelte'
import type {Confirmation} from './notifications/confirmation.svelte.ts'
import type {Toasts} from './notifications/toasts.svelte.ts'
import type {OrderList} from './orders/order-list.svelte.ts'

// Made by the root layout for the whole app
export const [getToasts, setToasts] = createContext<Toasts>()
export const [getConfirmation, setConfirmation] = createContext<Confirmation>()
export const [getOrderList, setOrderList] = createContext<OrderList>()
