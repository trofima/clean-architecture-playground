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

export interface OrderDataViewModel {
  id: string
  user: string
  billingAddress: string
  createdDate: string
  updatedDate: string
  sum: string
  paymentStatus: PaymentStatus
  fulfillmentStatus: FulfillmentStatus
  shippingAddress: string
}

export interface OrderViewModel {
  state: 'loading' | 'content' | 'error'
  saving: boolean
  backButton: {label: string, disabled: boolean}
  saveButton: {label: string, disabled: boolean}
  disabled: boolean
  data: OrderDataViewModel | undefined
  fieldErrors: Partial<Record<EditableOrderField, FieldError>>
  error: {title: string, description: string} | undefined
}

export interface OrderController {
  initialize: () => Promise<void>
  change: (field: EditableOrderField, value: string) => void
  close: () => Promise<void>
  confirmClose: () => Promise<boolean>
  save: () => Promise<void>
}

export const presentOrder = (presentation: OrderPresentation): OrderViewModel => {
  const {status} = presentation
  const isBusy = status === 'loading' || status === 'saving'
  const hasContent = status === 'editing' || status === 'saving'

  return {
    state: hasContent
      ? 'content'
      : status === 'failed'
        ? 'error'
        : 'loading',
    saving: status === 'saving',
    backButton: {
      label: 'Back',
      disabled: isBusy,
    },
    saveButton: {
      label: status === 'saving' ? 'Saving...' : 'Save',
      disabled: hasContent ? !presentation.canSave : true,
    },
    disabled: status === 'saving',
    data: hasContent ? formatData(presentation.order) : undefined,
    fieldErrors: hasContent ? presentation.fieldErrors : {},
    error: status === 'failed' ? presentError(presentation.error) : undefined,
  }
}

const formatData = ({user, createdDate, updatedDate, sum, ...rest}: OrderDetails): OrderDataViewModel => ({
  ...rest,
  user: user.name,
  billingAddress: user.billingAddress,
  createdDate: formatDate(createdDate),
  updatedDate: formatDate(updatedDate),
  sum: formatSum(sum),
})

const presentError = ({message, code}: Failure) => ({
  title: 'Order loading failed with error',
  description: code ? `${message} (${code})` : message,
})
