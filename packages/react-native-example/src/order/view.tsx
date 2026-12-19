import {ScrollView, StyleSheet, View} from 'react-native'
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
import type {EditableOrderField} from '@clean-architecture-playground/core'
import type {OrderViewModel} from './presenter'

export interface OrderController {
  initialize: () => Promise<void>
  change: (field: EditableOrderField, value: string) => void
  close: () => Promise<void>
  confirmClose: () => Promise<boolean>
  save: () => Promise<void>
}

interface OrderViewProps {
  viewModel: OrderViewModel
  controller: OrderController
}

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

export const OrderView = ({viewModel, controller}: OrderViewProps) => {
  const theme = useTheme()

  return (
    <View style={[styles.screen, {backgroundColor: theme.colors.background}]}>
      <Appbar.Header elevated>
        <Appbar.BackAction
          accessibilityLabel={viewModel.backButton.label}
          disabled={viewModel.backButton.disabled}
          onPress={() => void controller.close()}
        />
        <Appbar.Content
          title={viewModel.data ? `Order #${viewModel.data.id}` : 'Order'}
          subtitle={viewModel.data ? `${viewModel.data.user} · ${viewModel.data.sum}` : 'Order details'}
        />
        <Button
          mode="contained"
          compact
          disabled={viewModel.saveButton.disabled}
          onPress={() => void controller.save()}
          style={styles.saveButton}
        >
          {viewModel.saveButton.label}
        </Button>
      </Appbar.Header>

      {viewModel.saving && <ProgressBar indeterminate />}

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {viewModel.state === 'content' && viewModel.data ? (
          <View style={styles.sections}>
            <Card mode="outlined">
              <Card.Title title="Editable Parameters" subtitle={viewModel.data.sum} />
              <Card.Content style={styles.formFields}>
                <View style={styles.fieldGroup}>
                  <Text variant="labelMedium" style={{color: theme.colors.onSurfaceVariant}}>
                    Payment Status
                  </Text>
                  <SegmentedButtons
                    value={viewModel.data.paymentStatus}
                    onValueChange={(value) => controller.change('paymentStatus', value)}
                    buttons={[
                      {value: 'unpaid', label: 'unpaid', disabled: viewModel.disabled},
                      {value: 'paid', label: 'paid', disabled: viewModel.disabled},
                    ]}
                  />
                  {viewModel.fieldErrors.paymentStatus && (
                    <HelperText type="error" visible>
                      {viewModel.fieldErrors.paymentStatus.message}
                    </HelperText>
                  )}
                </View>

                <View style={styles.fieldGroup}>
                  <Text variant="labelMedium" style={{color: theme.colors.onSurfaceVariant}}>
                    Fulfillment Status
                  </Text>
                  <SegmentedButtons
                    value={viewModel.data.fulfillmentStatus}
                    onValueChange={(value) => controller.change('fulfillmentStatus', value)}
                    buttons={[
                      {value: 'pending', label: 'pending', disabled: viewModel.disabled},
                      {value: 'fulfilled', label: 'fulfilled', disabled: viewModel.disabled},
                    ]}
                  />
                  {viewModel.fieldErrors.fulfillmentStatus && (
                    <HelperText type="error" visible>
                      {viewModel.fieldErrors.fulfillmentStatus.message}
                    </HelperText>
                  )}
                </View>

                <View style={styles.fieldGroup}>
                  <TextInput
                    mode="outlined"
                    label="Shipping Address"
                    accessibilityLabel="Shipping Address"
                    value={viewModel.data.shippingAddress}
                    disabled={viewModel.disabled}
                    error={Boolean(viewModel.fieldErrors.shippingAddress)}
                    onChangeText={(value) => controller.change('shippingAddress', value)}
                    onSubmitEditing={() => void controller.save()}
                    returnKeyType="done"
                  />
                  <HelperText type="error" visible={Boolean(viewModel.fieldErrors.shippingAddress)}>
                    {viewModel.fieldErrors.shippingAddress?.message ?? ''}
                  </HelperText>
                </View>
              </Card.Content>
            </Card>

            <Card mode="outlined">
              <Card.Title title="Order Inspector" subtitle={`#${viewModel.data.id}`} />
              <Card.Content style={styles.inspectorContent}>
                <InspectorRow label="User Name" value={viewModel.data.user} />
                <Divider />
                <InspectorRow label="Sum" value={viewModel.data.sum} />
                <Divider />
                <InspectorRow label="Created Date" value={viewModel.data.createdDate} />
                <Divider />
                <InspectorRow label="Updated Date" value={viewModel.data.updatedDate} />
                <Divider />
                <InspectorRow label="Billing Address" value={viewModel.data.billingAddress} />
              </Card.Content>
            </Card>
          </View>
        ) : viewModel.state === 'error' && viewModel.error ? (
          <Surface
            mode="flat"
            accessibilityRole="alert"
            style={[styles.errorCard, {backgroundColor: theme.colors.errorContainer}]}
          >
            <Text variant="titleMedium" style={{color: theme.colors.onErrorContainer}}>
              {viewModel.error.title}
            </Text>
            <Text variant="bodyMedium" style={{color: theme.colors.onErrorContainer}}>
              {viewModel.error.description}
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
