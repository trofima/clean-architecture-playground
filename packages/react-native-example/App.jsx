import {useCallback, useEffect, useMemo, useRef, useState} from 'react'
import {Pressable, StatusBar, StyleSheet, Text, View} from 'react-native'
import {SafeAreaProvider} from 'react-native-safe-area-context'
import {NavigationContainer} from '@react-navigation/native'
import {createNativeStackNavigator} from '@react-navigation/native-stack'
import {makeOrderManagement} from '@clean-architecture-playground/core'
import {orderStore, userStore} from '@clean-architecture-playground/dummy-dependencies'
import {OrderManagementContext} from './src/common/order-management-context.js'
import {cardShadow, colors, radii} from './src/common/theme.js'
import {appNavigator, navigationRef} from './src/dependencies/navigator.js'
import {Notifier} from './src/dependencies/notifier.js'
import {OrderList} from './src/order-list/index.jsx'
import {Order} from './src/order/index.jsx'

const Stack = createNativeStackNavigator()

const App = () => {
  const [toast, setToast] = useState(null)
  const toastTimerRef = useRef(null)

  const hideToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current)
      toastTimerRef.current = null
    }
    setToast(null)
  }, [])

  const showToast = useCallback((notification) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    setToast(notification)
    toastTimerRef.current = setTimeout(() => {
      setToast(null)
      toastTimerRef.current = null
    }, 3500)
  }, [])

  useEffect(() => () => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
  }, [])

  const orderManagement = useMemo(() => makeOrderManagement({
    orderStore,
    userStore,
    notifier: new Notifier({onNotify: showToast}),
    navigator: appNavigator,
  }), [showToast])

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor={colors.brandDark} />
      <OrderManagementContext.Provider value={orderManagement}>
        <NavigationContainer ref={navigationRef}>
          <Stack.Navigator initialRouteName="/" screenOptions={{headerShown: false}}>
            <Stack.Screen name="/" component={OrderList} />
            <Stack.Screen name="/order" component={Order} />
          </Stack.Navigator>
        </NavigationContainer>

        {toast && (
          <View style={styles.toastContainer} pointerEvents="box-none">
            <Pressable
              style={[styles.toast, toast.type === 'error' && styles.toastError]}
              onPress={hideToast}
            >
              <Text style={styles.toastText}>{toast.message}</Text>
            </Pressable>
          </View>
        )}
      </OrderManagementContext.Provider>
    </SafeAreaProvider>
  )
}

const styles = StyleSheet.create({
  toastContainer: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 24,
    alignItems: 'center',
  },
  toast: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: radii.md,
    backgroundColor: colors.brandDark,
    borderLeftWidth: 4,
    borderLeftColor: colors.brandCyan,
    maxWidth: '100%',
    ...cardShadow,
  },
  toastError: {
    borderLeftColor: colors.statusErrorText,
  },
  toastText: {
    color: colors.textOnDark,
    fontSize: 14,
    fontWeight: '500',
  },
})

export default App
