import {vi} from 'vitest'

vi.mock('@expo/vector-icons/MaterialCommunityIcons', () => ({
  default: () => null,
}))

vi.mock('@expo/vector-icons', () => ({
  MaterialCommunityIcons: () => null,
}))

// jsdom lacks matchMedia used by react-native-paper
if (typeof window !== 'undefined' && !window.matchMedia)
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  })
