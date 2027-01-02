import type {
  EditableOrderField,
  Failure,
  FieldError,
  FulfillmentStatus,
  OrderDetails,
  OrderPresentation,
  PaymentStatus,
} from '@clean-architecture-playground/core'
import {formatDate, formatSum} from '@/common/formatters'

export interface OrderContentViewModel {
  heading: {id: string, user: string, sum: string}
  statuses: {
    paymentStatus: PaymentStatus
    fulfillmentStatus: FulfillmentStatus
    paymentError: string | undefined
    fulfillmentError: string | undefined
    disabled: boolean
  }
  address: {value: string, error: string | undefined, disabled: boolean}
  inspector: {id: string, user: string, sum: string, createdDate: string, updatedDate: string, billingAddress: string}
}

export interface OrderViewModel {
  state: 'loading' | 'content' | 'error'
  saving: boolean
  backButton: {label: string, disabled: boolean}
  saveButton: {label: string, disabled: boolean}
  content: OrderContentViewModel | undefined
  error: {title: string, description: string} | undefined
}

// Each section of the screen has its own part of the view model
export const presentOrder = (presentation: OrderPresentation): OrderViewModel => {
  const {status} = presentation
  const isBusy = status === 'loading' || status === 'saving'
  const hasContent = status === 'editing' || status === 'saving'

  return {
    state: hasContent ? 'content' : status === 'failed' ? 'error' : 'loading',
    saving: status === 'saving',
    backButton: {label: 'Back', disabled: isBusy},
    saveButton: {
      label: status === 'saving' ? 'Saving...' : 'Save',
      disabled: hasContent ? !presentation.canSave : true,
    },
    content: hasContent ? presentContent(presentation.order, presentation.fieldErrors, status === 'saving') : undefined,
    error: status === 'failed' ? presentError(presentation.error) : undefined,
  }
}

const presentContent = (
  {id, user, sum, createdDate, updatedDate, paymentStatus, fulfillmentStatus, shippingAddress}: OrderDetails,
  fieldErrors: Partial<Record<EditableOrderField, FieldError>>,
  disabled: boolean,
): OrderContentViewModel => {
  const heading = {id, user: user.name, sum: formatSum(sum)}
  return {
    heading,
    statuses: {
      paymentStatus, fulfillmentStatus, disabled,
      paymentError: fieldErrors.paymentStatus?.message,
      fulfillmentError: fieldErrors.fulfillmentStatus?.message,
    },
    address: {value: shippingAddress, error: fieldErrors.shippingAddress?.message, disabled},
    inspector: {
      ...heading,
      createdDate: formatDate(createdDate),
      updatedDate: formatDate(updatedDate),
      billingAddress: user.billingAddress,
    },
  }
}

const presentError = ({message, code}: Failure) => ({
  title: 'Order loading failed with error',
  description: code ? `${message} (${code})` : message,
})
