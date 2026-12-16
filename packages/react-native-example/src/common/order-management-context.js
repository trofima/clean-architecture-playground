import {createContext, useContext} from 'react'

export const OrderManagementContext = createContext(null)

export const useOrderManagement = () => useContext(OrderManagementContext)
