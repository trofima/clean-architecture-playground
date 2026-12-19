import {getOrder} from '#lib/api/orders.ts'
import type {PageLoad} from './$types'

// Not awaited: the page shows at once, loading the order
export const load: PageLoad = ({params, fetch}) => ({order: getOrder(params.id, {fetch})})
