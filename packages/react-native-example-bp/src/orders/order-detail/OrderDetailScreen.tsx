import {useCallback, useEffect, useRef} from 'react'
import {ScrollView, StyleSheet, View} from 'react-native'
import {Controller, useForm, type Resolver} from 'react-hook-form'
import {router, usePreventRemove} from 'expo-router'
import {
  ActivityIndicator,
  Appbar,
  Button,
  Card,
  Divider,
  HelperText,
  ProgressBar,
  SegmentedButtons,
  Surface,
  Text,
  TextInput,
  useTheme,
} from 'react-native-paper'
import * as z from 'zod/mini'
import {useUiStore} from '@/shared/confirmation-store'
import {formatCurrency, formatDate} from '@/shared/formatters'
import {fulfillmentStatuses, paymentStatuses, type Order, type OrderChanges} from '../data-access/order'
import {orderChangesSchema} from '../data-access/order-schemas'
import {toApiError} from '../data-access/orders-api'
import {useOrderQuery, useSaveOrderMutation} from '../data-access/queries'

const orderChangesResolver: Resolver<OrderChanges> = async (values) => {
  const result = z.safeParse(orderChangesSchema, values)
  if (result.success) return {values: result.data, errors: {}}

  const errors: Record<string, {type: string, message: string}> = {}
  for (const issue of result.error.issues) {
    const field = String(issue.path[0] ?? 'root')
    if (!errors[field]) errors[field] = {type: issue.code, message: issue.message}
  }
  return {values: {}, errors}
}

const pickChanges = ({paymentStatus, fulfillmentStatus, shippingAddress}: Order): OrderChanges => ({
  paymentStatus,
  fulfillmentStatus,
  shippingAddress,
})

const areSame = (one: OrderChanges, other: OrderChanges) =>
  one.paymentStatus === other.paymentStatus &&
  one.fulfillmentStatus === other.fulfillmentStatus &&
  one.shippingAddress === other.shippingAddress

const InspectorRow = ({label, value}: {label: string, value: string}) => {
  const theme = useTheme()
  return (
    <View style={styles.inspectorRow}>
      <Text variant="labelMedium" style={{color: theme.colors.onSurfaceVariant}}>
        {label}
      </Text>
      <Text variant="bodyMedium">{value}</Text>
    </View>
  )
}

export const OrderDetailScreen = ({id}: {id: string}) => {
  const theme = useTheme()
  const ask = useUiStore((state) => state.ask)
  const askingRef = useRef(false)

  const orderQuery = useOrderQuery(id)
  const saveMutation = useSaveOrderMutation()

  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: {errors, isValid},
  } = useForm<OrderChanges>({
    resolver: orderChangesResolver,
    mode: 'onChange',
    defaultValues: {
      paymentStatus: 'unpaid',
      fulfillmentStatus: 'pending',
      shippingAddress: '',
    },
  })

  useEffect(() => {
    if (orderQuery.data) reset(pickChanges(orderQuery.data))
  }, [orderQuery.data, reset])

  const currentValues = watch()
  const hasUnsavedChanges = Boolean(orderQuery.data) && !areSame(pickChanges(orderQuery.data!), currentValues)

  const saving = saveMutation.isPending
  const canSave = hasUnsavedChanges && isValid && !saving

  const confirmDiscard = useCallback(() =>
    ask({
      title: 'Discard changes?',
      message: 'Changes will be lost. Are you sure you want to close this order?',
      confirmLabel: 'Discard',
      tone: 'warning',
    }), [ask])

  const disablePrevention = usePreventRemove(hasUnsavedChanges, ({repeat}) => {
    if (askingRef.current) return
    askingRef.current = true

    void confirmDiscard().then((confirmed) => {
      askingRef.current = false
      if (!confirmed) return
      disablePrevention()
      repeat()
    })
  })

  const leaveScreen = () => {
    if (router.canGoBack()) {
      router.back()
      return
    }
    router.replace('/')
  }

  const handleBack = async () => {
    if (hasUnsavedChanges) {
      const confirmed = await confirmDiscard()
      if (!confirmed) return
      disablePrevention()
    }
    leaveScreen()
  }

  const onSubmit = handleSubmit((changes) => {
    if (!orderQuery.data || !hasUnsavedChanges) return
    saveMutation.mutate({...orderQuery.data, ...changes}, {
      // Only the mounted screen should navigate. The mutation always updates the cache.
      onSuccess: (saved) => {
        reset(pickChanges(saved))
        disablePrevention()
        leaveScreen()
      },
    })
  })

  const order = orderQuery.data
  const loadError = orderQuery.isError ? toApiError(orderQuery.error) : undefined

  return (
    <View style={[styles.screen, {backgroundColor: theme.colors.background}]}>
      <Appbar.Header elevated>
        <Appbar.BackAction
          accessibilityLabel="Back"
          disabled={orderQuery.isPending || saving}
          onPress={() => void handleBack()}
        />
        <Appbar.Content
          title={order ? `Order #${order.id}` : 'Order'}
          subtitle={order ? `${order.user.name} · ${formatCurrency(order.sum)}` : 'Order details'}
        />
        <Button
          mode="contained"
          compact
          disabled={!canSave}
          onPress={() => void onSubmit()}
          style={styles.saveButton}
        >
          {saving ? 'Saving...' : 'Save'}
        </Button>
      </Appbar.Header>

      {saving && <ProgressBar indeterminate />}

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {order ? (
          <View style={styles.sections}>
            <Card mode="outlined">
              <Card.Title title="Editable Parameters" subtitle={formatCurrency(order.sum)} />
              <Card.Content style={styles.formFields}>
                <View style={styles.fieldGroup}>
                  <Text variant="labelMedium" style={{color: theme.colors.onSurfaceVariant}}>
                    Payment Status
                  </Text>
                  <Controller
                    control={control}
                    name="paymentStatus"
                    render={({field}) => (
                      <SegmentedButtons
                        value={field.value}
                        onValueChange={field.onChange}
                        buttons={paymentStatuses.map((status) => ({
                          value: status,
                          label: status,
                          disabled: saving,
                        }))}
                      />
                    )}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text variant="labelMedium" style={{color: theme.colors.onSurfaceVariant}}>
                    Fulfillment Status
                  </Text>
                  <Controller
                    control={control}
                    name="fulfillmentStatus"
                    render={({field}) => (
                      <SegmentedButtons
                        value={field.value}
                        onValueChange={field.onChange}
                        buttons={fulfillmentStatuses.map((status) => ({
                          value: status,
                          label: status,
                          disabled: saving,
                        }))}
                      />
                    )}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Controller
                    control={control}
                    name="shippingAddress"
                    render={({field}) => (
                      <TextInput
                        mode="outlined"
                        label="Shipping Address"
                        accessibilityLabel="Shipping Address"
                        value={field.value}
                        disabled={saving}
                        error={Boolean(errors.shippingAddress)}
                        onBlur={field.onBlur}
                        onChangeText={field.onChange}
                        onSubmitEditing={() => void onSubmit()}
                        returnKeyType="done"
                      />
                    )}
                  />
                  <HelperText type="error" visible={Boolean(errors.shippingAddress)}>
                    {errors.shippingAddress?.message ?? ''}
                  </HelperText>
                </View>
              </Card.Content>
            </Card>

            <Card mode="outlined">
              <Card.Title title="Order Inspector" subtitle={`#${order.id}`} />
              <Card.Content style={styles.inspectorContent}>
                <InspectorRow label="User Name" value={order.user.name} />
                <Divider />
                <InspectorRow label="Sum" value={formatCurrency(order.sum)} />
                <Divider />
                <InspectorRow label="Created Date" value={formatDate(order.createdDate)} />
                <Divider />
                <InspectorRow label="Updated Date" value={formatDate(order.updatedDate)} />
                <Divider />
                <InspectorRow label="Billing Address" value={order.user.billingAddress} />
              </Card.Content>
            </Card>
          </View>
        ) : loadError ? (
          <Surface
            mode="flat"
            accessibilityRole="alert"
            style={[styles.errorCard, {backgroundColor: theme.colors.errorContainer}]}
          >
            <Text variant="titleMedium" style={{color: theme.colors.onErrorContainer}}>
              Order loading failed with error
            </Text>
            <Text variant="bodyMedium" style={{color: theme.colors.onErrorContainer}}>
              {loadError.message}
              {loadError.code ? ` (${loadError.code})` : ''}
            </Text>
          </Surface>
        ) : (
          <View style={styles.loadingState}>
            <ActivityIndicator size="large" accessibilityLabel="Loading order" />
            <Text variant="bodyMedium" style={{color: theme.colors.onSurfaceVariant}}>
              Loading order...
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  saveButton: {
    marginRight: 12,
  },
  scrollContent: {
    padding: 16,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },
  sections: {
    gap: 16,
  },
  formFields: {
    gap: 16,
  },
  fieldGroup: {
    gap: 6,
  },
  inspectorContent: {
    gap: 10,
  },
  inspectorRow: {
    gap: 2,
  },
  errorCard: {
    padding: 16,
    borderRadius: 12,
    gap: 6,
  },
  loadingState: {
    paddingVertical: 64,
    alignItems: 'center',
    gap: 12,
  },
})
