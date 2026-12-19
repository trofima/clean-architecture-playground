import {Platform} from 'react-native'

export const resolveBackendUrl = (
  envUrl = process.env.EXPO_PUBLIC_API_URL,
  os = Platform.OS,
): string => {
  if (envUrl) return envUrl.replace(/\/+$/, '')
  return os === 'android' ? 'http://10.0.2.2:3001/api' : 'http://localhost:3001/api'
}

export const BACKEND_URL = resolveBackendUrl()
