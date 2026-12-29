import {benchmark} from './hyperfine.mjs'

// Both Mocha configs include the entire suite. Keep their setup but select one file.
benchmark('cold', [
  ['Node + Mocha (core)', 'cd packages/core && npx mocha --no-config --ui tdd src/order/use-cases/change-order-field.test.js'],
  ['Mocha + happy-dom (native)', 'cd packages/native-example && LC_ALL=en_US.UTF-8 TZ=UTC npx mocha --no-config --ui tdd --node-option conditions=browser --require ./test-setup.js src/order/controller.test.js'],
  ['Vitest + jsdom (react)', 'cd packages/react-example && npx vitest run src/order/presenter.test.ts'],
  ['Vitest + TestBed (angular-bp)', 'cd packages/angular-example-bp && npx ng test --watch=false --include src/app/app.routes.spec.ts'],
  ['Vitest Browser (svelte-bp)', 'cd packages/svelte-example-bp && npx vitest run src/lib/ui/on-end-reached.svelte.spec.ts'],
  ['Jest (rn-bp)', 'cd packages/react-native-example-bp && npx jest src/shared/backend.test.ts'],
])
