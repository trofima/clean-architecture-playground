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
import {ReactNativeLogo} from '../common/ReactNativeLogo.jsx'
import {cardShadow, colors, radii} from '../common/theme.js'

const paymentOptions = [
  {value: 'unpaid', label: 'Unpaid'},
  {value: 'paid', label: 'Paid'},
]

const fulfillmentOptions = [
  {value: 'pending', label: 'Pending'},
  {value: 'fulfilled', label: 'Fulfilled'},
]

const ReadonlyField = ({label, value, tabular = false, half = false}) => (
  <View style={[styles.field, half && styles.halfField]}>
    <Text style={styles.label}>{label}</Text>
    <TextInput
      style={[styles.input, styles.readonlyInput, tabular && styles.tabular]}
      value={value}
      editable={false}
    />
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
            onPress={() => onChange(option.value)}
            style={({pressed}) => [
              styles.optionButton,
              selected && styles.optionButtonSelected,
              pressed && !disabled && !selected && styles.optionButtonPressed,
              error && styles.invalidInput,
              disabled && styles.disabled,
            ]}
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
  <View style={styles.screen}>
    <SafeAreaView style={styles.brandBanner} edges={['top', 'left', 'right']}>
      <View style={styles.accentBar} />
      <View style={styles.brandHeader}>
        <View style={styles.brandTitle}>
          <ReactNativeLogo size={36} />
          <View style={styles.brandText}>
            <Text style={styles.title}>React Native Example</Text>
            <Text style={styles.subtitle}>Order Details</Text>
          </View>
        </View>

        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            disabled={viewModel.backButton.disabled}
            onPress={controller.close}
            style={({pressed}) => [
              styles.btnSecondary,
              pressed && !viewModel.backButton.disabled && styles.btnSecondaryPressed,
              viewModel.backButton.disabled && styles.disabled,
            ]}
          >
            <Text style={styles.btnSecondaryText}>← {viewModel.backButton.label}</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            disabled={viewModel.saveButton.disabled}
            onPress={controller.save}
            style={({pressed}) => [
              styles.btnPrimary,
              pressed && !viewModel.saveButton.disabled && styles.btnPrimaryPressed,
              viewModel.saveButton.disabled && styles.disabled,
            ]}
          >
            <Text style={styles.btnPrimaryText}>{viewModel.saveButton.label}</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>

    <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
      <View style={styles.orderCard}>
        {viewModel.state === 'content' && (
          <>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>
                Order <Text style={styles.orderNumber}>#{viewModel.data.id}</Text>
              </Text>
              <View style={styles.sumPill}>
                <Text style={styles.sumPillText}>${viewModel.data.sum}</Text>
              </View>
            </View>

            <View style={styles.form}>
              <View style={styles.fieldRow}>
                <ReadonlyField label="User Name" value={viewModel.data.user} half />
                <ReadonlyField label="Sum" value={`$${viewModel.data.sum}`} tabular half />
              </View>

              <View style={styles.fieldRow}>
                <ReadonlyField label="Created Date" value={viewModel.data.createdDate} tabular half />
                <ReadonlyField label="Updated Date" value={viewModel.data.updatedDate} tabular half />
              </View>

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
            </View>
          </>
        )}

        {viewModel.state === 'error' && (
          <View style={styles.errorState} accessibilityRole="alert">
            <Text style={styles.errorTitle}>{viewModel.error.title}</Text>
            <Text style={styles.errorMessage}>{viewModel.error.description}</Text>
          </View>
        )}

        {viewModel.state === 'loading' && (
          <View style={styles.loadingState}>
            <ActivityIndicator size="large" color={colors.brandPrimary} />
            <Text style={styles.loadingText}>Loading order...</Text>
          </View>
        )}
      </View>
    </ScrollView>
  </View>
)

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bgPage,
  },
  brandBanner: {
    backgroundColor: colors.brandDark,
  },
  accentBar: {
    height: 3,
    backgroundColor: colors.brandCyan,
  },
  brandHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  brandTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  brandText: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
    color: colors.textOnDark,
  },
  subtitle: {
    marginTop: 1,
    fontSize: 12,
    color: colors.brandMutedOnDark,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  btnPrimary: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.md,
    backgroundColor: colors.brandPrimary,
    borderWidth: 1,
    borderColor: colors.brandCyan,
  },
  btnPrimaryPressed: {
    backgroundColor: colors.brandPrimaryPressed,
  },
  btnPrimaryText: {
    color: colors.textOnDark,
    fontSize: 13,
    fontWeight: '600',
  },
  btnSecondary: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: radii.md,
    backgroundColor: colors.brandSurfaceDark,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  btnSecondaryPressed: {
    borderColor: colors.brandCyan,
  },
  btnSecondaryText: {
    color: colors.textOnDark,
    fontSize: 13,
    fontWeight: '600',
  },
  disabled: {
    opacity: 0.5,
  },
  body: {
    padding: 14,
    paddingBottom: 32,
  },
  orderCard: {
    backgroundColor: colors.bgSurface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    overflow: 'hidden',
    ...cardShadow,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: colors.bgSubtle,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  orderNumber: {
    color: colors.brandPrimary,
    fontVariant: ['tabular-nums'],
  },
  sumPill: {
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.brandPrimarySoft,
    borderWidth: 1,
    borderColor: colors.brandPrimaryBorder,
  },
  sumPillText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.brandPrimary,
    fontVariant: ['tabular-nums'],
  },
  form: {
    padding: 16,
    gap: 14,
  },
  fieldRow: {
    flexDirection: 'row',
    gap: 12,
  },
  field: {
    gap: 6,
  },
  halfField: {
    flex: 1,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    color: colors.brandSlate,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.sm,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: colors.textPrimary,
    backgroundColor: colors.bgSurface,
  },
  readonlyInput: {
    backgroundColor: colors.bgSubtle,
    borderColor: colors.borderSubtle,
    color: colors.textSecondary,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  invalidInput: {
    borderColor: colors.statusErrorText,
    backgroundColor: colors.statusErrorBg,
  },
  optionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  optionButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.bgSurface,
    alignItems: 'center',
  },
  optionButtonPressed: {
    borderColor: colors.brandPrimary,
    backgroundColor: colors.brandPrimarySoft,
  },
  optionButtonSelected: {
    borderColor: colors.brandPrimary,
    backgroundColor: colors.brandPrimary,
  },
  optionText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  optionTextSelected: {
    color: colors.textOnDark,
  },
  fieldError: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.statusErrorText,
  },
  loadingState: {
    paddingVertical: 56,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.brandSlate,
  },
  errorState: {
    margin: 16,
    padding: 16,
    borderRadius: radii.md,
    backgroundColor: colors.statusErrorBg,
    borderWidth: 1,
    borderColor: colors.statusErrorBorder,
  },
  errorTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.statusErrorText,
  },
  errorMessage: {
    marginTop: 4,
    fontSize: 14,
    color: colors.statusErrorText,
  },
})
