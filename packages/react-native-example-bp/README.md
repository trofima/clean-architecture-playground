# react-native-example-bp

The same order management app as [react-native-example](../react-native-example), built the conventional React Native way without [core](../core) — using the modern Expo + React Native Paper client-side stack.

## Stack

| Concern | Choice |
| --- | --- |
| Framework | Expo SDK 58 + React Native 0.89 + React 19 + TypeScript |
| Routing | Expo Router (file-based routing, typed routes, `beforeRemove` unsaved-changes guard) |
| UI & Styling | React Native Paper (Material Design 3: Appbar, Card, Chip, SegmentedButtons, Dialog, Snackbar) |
| Server state | TanStack Query (`useInfiniteQuery`, `useQuery`, `useMutation` with cache sync) |
| Client UI state | Zustand (confirmation dialog, pending removal tracking, error snackbar) |
| Forms & validation | React Hook Form + Zod (`zod/mini`) |
| Data | `fetch` against [dummy-backend](../dummy-backend), validated at runtime with Zod |
| Unit / Integration tests | Jest (jest-expo) + React Native Testing Library + `tsc --noEmit` |

## Configuration

By default, requests target `http://localhost:3001/api` on Web/iOS and `http://10.0.2.2:3001/api` on Android emulators. Start [dummy-backend](../dummy-backend) first (`npm start` in `packages/dummy-backend`), or override the URL with `EXPO_PUBLIC_API_URL`.

## Scripts

```bash
npm run web        # Expo Metro web dev server
npm run android    # Launch on Android emulator / device
npm run ios        # Launch on iOS simulator / device (macOS)
npm run build:web  # Static web SPA export via Metro (dist/)
npm test           # Jest component and API tests
npm run typecheck      # TypeScript check
npm run test:watch # Jest in watch mode
npm run test:coverage # Jest coverage for application code in src
npm run lint       # ESLint
```

Screen tests render React Native Paper with the app’s query client, forms and confirmation store. They substitute the orders API and Expo Router, including the callback for blocked navigation. API tests mock fetch. No device, browser or running backend is required.
