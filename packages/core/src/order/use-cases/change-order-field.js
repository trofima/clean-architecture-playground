import {Order} from '../order.js'

export const makeChangeOrderField = ({order}) => (name, value) => {
  order.update(Order.updateField, {name, value})
}
