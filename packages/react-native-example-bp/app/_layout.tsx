import {useState} from 'react'
import {Stack} from 'expo-router'
import {StatusBar} from 'expo-status-bar'
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons'
import {QueryClientProvider} from '@tanstack/react-query'
import {PaperProvider} from 'react-native-paper'
import {SafeAreaProvider} from 'react-native-safe-area-context'
import {makeQueryClient} from '@/orders/data-access/queries'
import {ConfirmationDialogHost} from '@/shared/ConfirmationDialog'
import {ErrorSnackbarHost} from '@/shared/ErrorSnackbar'
import {appTheme} from '@/shared/theme'

export default function RootLayout() {
  const [queryClient] = useState(makeQueryClient)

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
        <QueryClientProvider client={queryClient}>
          <StatusBar style="dark" />
          <Stack screenOptions={{headerShown: false}}>
            <Stack.Screen name="index" />
            <Stack.Screen name="orders/[id]" />
          </Stack>
          <ConfirmationDialogHost />
          <ErrorSnackbarHost />
        </QueryClientProvider>
      </PaperProvider>
    </SafeAreaProvider>
  )
}
