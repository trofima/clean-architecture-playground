import {useCallback, useState} from 'react'

// Only a pull gesture should start the native refresh indicator.
export const usePullToRefresh = (refresh: (() => Promise<void>) | undefined) => {
  const [refreshing, setRefreshing] = useState(false)
  const onRefresh = useCallback(async () => {
    if (!refresh) return
    setRefreshing(true)
    try {
      await refresh()
    } finally {
      setRefreshing(false)
    }
  }, [refresh])

  return {refreshing, onRefresh}
}
