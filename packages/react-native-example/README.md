# react-native-example

Clean Architecture Playground integration for React Native using **Expo (New Architecture) + Expo Router + React Native Paper + TypeScript**, wired to [core](../core) and [dummy-backend](../dummy-backend).

## Stack

| Concern | Choice |
| --- | --- |
| Framework | Expo SDK 58 + React Native 0.89 + React 19 + TypeScript |
| Routing | Expo Router (file-based routing, typed routes, `beforeRemove` unsaved-changes guard) |
| UI & Styling | React Native Paper (Material Design 3: Appbar, Card, Chip, SegmentedButtons, Dialog, Snackbar) |
| Business logic | [`@clean-architecture-playground/core`](../core) (use cases, entities, presentations, event bus) |
| Data | `fetch` stores (`HttpOrderStore`, `HttpUserStore`) against [dummy-backend](../dummy-backend) |
| Unit / Integration tests | Vitest + Testing Library (`jsdom` + `react-native-web`) + `tsc --noEmit` |

## Configuration

By default, requests target `http://localhost:3001/api` on Web/iOS and `http://10.0.2.2:3001/api` on Android emulators. Start [dummy-backend](../dummy-backend) first (`npm start` in `packages/dummy-backend`), or override the URL with `EXPO_PUBLIC_API_URL`.

## Scripts

```bash
npm run web        # Expo Metro web dev server
npm run android    # Launch on Android emulator / device
npm run ios        # Launch on iOS simulator / device (macOS)
npm run build:web  # Static web SPA export via Metro (dist/)
npm test           # Vitest unit/integration tests
npm run typecheck      # TypeScript check
npm run test:watch # Vitest in watch mode
npm run lint       # ESLint
```
