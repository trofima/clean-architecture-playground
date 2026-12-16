import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import {SafeAreaView} from 'react-native-safe-area-context'

const paymentOptions = [
  {value: 'unpaid', label: 'Unpaid'},
  {value: 'paid', label: 'Paid'},
]

const fulfillmentOptions = [
  {value: 'pending', label: 'Pending'},
  {value: 'fulfilled', label: 'Fulfilled'},
]

const ReadonlyField = ({label, value}) => (
  <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <TextInput style={[styles.input, styles.readonlyInput]} value={value} editable={false} />
  </View>
)

const SelectField = ({label, options, value, disabled, error, onChange}) => (
  <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <View style={styles.optionsRow}>
      {options.map((option) => {
        const selected = option.value === value
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            disabled={disabled}
            style={[
              styles.optionButton,
              selected && styles.optionButtonSelected,
              error && styles.invalidInput,
              disabled && styles.disabled,
            ]}
            onPress={() => onChange(option.value)}
          >
            <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
              {option.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
    {error && <Text style={styles.fieldError}>{error.message}</Text>}
  </View>
)

export const OrderView = ({viewModel, controller}) => (
  <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
    <View style={styles.header}>
      <Pressable
        accessibilityRole="button"
        disabled={viewModel.backButton.disabled}
        style={[styles.secondaryButton, viewModel.backButton.disabled && styles.disabled]}
        onPress={controller.close}
      >
        <Text style={styles.secondaryButtonText}>← {viewModel.backButton.label}</Text>
      </Pressable>

      <Text style={styles.headerTitle}>
        {viewModel.data ? `Order #${viewModel.data.id}` : 'Order Details'}
      </Text>

      <Pressable
        accessibilityRole="button"
        disabled={viewModel.saveButton.disabled}
        style={[styles.primaryButton, viewModel.saveButton.disabled && styles.disabled]}
        onPress={controller.save}
      >
        <Text style={styles.primaryButtonText}>{viewModel.saveButton.label}</Text>
      </Pressable>
    </View>

    {viewModel.state === 'content' && (
      <ScrollView contentContainerStyle={styles.form}>
        <ReadonlyField label="User Name" value={viewModel.data.user} />
        <ReadonlyField label="Sum" value={`$${viewModel.data.sum}`} />
        <ReadonlyField label="Created Date" value={viewModel.data.createdDate} />
        <ReadonlyField label="Updated Date" value={viewModel.data.updatedDate} />

        <SelectField
          label="Payment Status"
          options={paymentOptions}
          value={viewModel.data.paymentStatus}
          disabled={viewModel.disabled}
          error={viewModel.fieldErrors.paymentStatus}
          onChange={(value) => controller.change('paymentStatus', value)}
        />

        <SelectField
          label="Fulfillment Status"
          options={fulfillmentOptions}
          value={viewModel.data.fulfillmentStatus}
          disabled={viewModel.disabled}
          error={viewModel.fieldErrors.fulfillmentStatus}
          onChange={(value) => controller.change('fulfillmentStatus', value)}
        />

        <View style={styles.field}>
          <Text style={styles.label}>Shipping Address</Text>
          <TextInput
            style={[
              styles.input,
              viewModel.disabled && styles.readonlyInput,
              viewModel.fieldErrors.shippingAddress && styles.invalidInput,
            ]}
            value={viewModel.data.shippingAddress}
            editable={!viewModel.disabled}
            onChangeText={(value) => controller.change('shippingAddress', value)}
          />
          {viewModel.fieldErrors.shippingAddress && (
            <Text style={styles.fieldError}>{viewModel.fieldErrors.shippingAddress.message}</Text>
          )}
        </View>

        <ReadonlyField label="Billing Address" value={viewModel.data.billingAddress} />
      </ScrollView>
    )}

    {viewModel.state === 'error' && (
      <View style={styles.errorBox}>
        <Text style={styles.errorTitle}>{viewModel.error.title}</Text>
        <Text style={styles.errorMessage}>{viewModel.error.description}</Text>
      </View>
    )}

    {viewModel.state === 'loading' && (
      <View style={styles.loadingBox}>
        <ActivityIndicator size="large" />
        <Text style={styles.loadingText}>Loading order...</Text>
      </View>
    )}
  </SafeAreaView>
)

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    backgroundColor: '#ffffff',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  primaryButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#111827',
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  secondaryButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d1d5db',
    backgroundColor: '#ffffff',
  },
  secondaryButtonText: {
    color: '#111827',
    fontSize: 14,
    fontWeight: '600',
  },
  disabled: {
    opacity: 0.5,
  },
  form: {
    padding: 16,
    gap: 14,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    color: '#4b5563',
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#111827',
    backgroundColor: '#ffffff',
  },
  readonlyInput: {
    backgroundColor: '#f3f4f6',
    color: '#4b5563',
  },
  invalidInput: {
    borderColor: '#b91c1c',
    backgroundColor: '#fef2f2',
  },
  optionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  optionButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d1d5db',
    backgroundColor: '#ffffff',
    alignItems: 'center',
  },
  optionButtonSelected: {
    borderColor: '#111827',
    backgroundColor: '#111827',
  },
  optionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  optionTextSelected: {
    color: '#ffffff',
  },
  fieldError: {
    fontSize: 13,
    color: '#b91c1c',
  },
  loadingBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 15,
    color: '#6b7280',
  },
  errorBox: {
    margin: 16,
    padding: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#fecaca',
    backgroundColor: '#fef2f2',
  },
  errorTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#b91c1c',
  },
  errorMessage: {
    fontSize: 14,
    color: '#b91c1c',
    marginTop: 4,
  },
})
