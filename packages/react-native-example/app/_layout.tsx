import {useEffect, useRef} from 'react'
import {Stack, router} from 'expo-router'
import {StatusBar} from 'expo-status-bar'
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons'
import {PaperProvider} from 'react-native-paper'
import {SafeAreaProvider} from 'react-native-safe-area-context'
import {makeOrderManagement} from '@clean-architecture-playground/core'
import {AppContext, makeAppOrderList, type AppDependencies} from '@/common/app-context'
import {ConfirmationHost} from '@/common/confirmation-host'
import {ErrorSnackbar} from '@/common/error-snackbar'
import {appTheme} from '@/common/theme'
import {HttpOrderStore} from '@/dependencies/http-order-store'
import {HttpUserStore} from '@/dependencies/http-user-store'
import {ExpoNavigator} from '@/dependencies/navigator'
import {PaperNotifier} from '@/dependencies/notifier'
import {PaperPrompter} from '@/dependencies/prompter'

const createAppComposition = () => {
  const notifier = new PaperNotifier()
  const prompter = new PaperPrompter()
  const orderManagement = makeOrderManagement({
    orderStore: new HttpOrderStore(),
    userStore: new HttpUserStore(),
    notifier,
    prompter,
    navigator: new ExpoNavigator(router),
  })
  const {orderList, disposeAppOrderList} = makeAppOrderList(orderManagement)
  const dependencies: AppDependencies = {orderManagement, orderList, notifier, prompter}
  return {dependencies, disposeAppOrderList}
}

export default function RootLayout() {
  const compositionRef = useRef<ReturnType<typeof createAppComposition> | null>(null)
  if (!compositionRef.current) compositionRef.current = createAppComposition()
  const {dependencies, disposeAppOrderList} = compositionRef.current

  useEffect(() => () => disposeAppOrderList(), [disposeAppOrderList])

  return (
    <SafeAreaProvider>
      <PaperProvider
        theme={appTheme}
        settings={{
          icon: ({name, ...props}) => (
            <MaterialCommunityIcons
              name={name as keyof typeof MaterialCommunityIcons.glyphMap}
              {...props}
            />
          ),
        }}
      >
        <StatusBar style="dark" />
        <AppContext.Provider value={dependencies}>
          <Stack screenOptions={{headerShown: false}}>
            <Stack.Screen name="index" />
            <Stack.Screen name="orders/[id]" />
          </Stack>
          <ConfirmationHost prompter={dependencies.prompter} />
          <ErrorSnackbar notifier={dependencies.notifier} />
        </AppContext.Provider>
      </PaperProvider>
    </SafeAreaProvider>
  )
}
