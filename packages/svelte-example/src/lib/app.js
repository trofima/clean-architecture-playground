import {createContext} from 'svelte'

// What the composition root (the root layout) gives the pages: {orderManagement, orderList, navigator}
export const [getApp, setApp] = createContext()
