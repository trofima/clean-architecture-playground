import type {ReactNode} from 'react'
import {act, cleanup, render, waitFor} from '@testing-library/react'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {
  BaseNavigationContainer,
  createNavigationContainerRef,
  createNavigatorFactory,
  StackRouter,
  useNavigationBuilder,
  type DefaultNavigatorOptions,
  type ParamListBase,
  type StackNavigationState,
  type StackRouterOptions,
} from 'expo-router/react-navigation'
import {useConfirmLeaving} from './use-confirm-leaving'

// A real stack navigator, from the same React Navigation that expo-router's hooks use.
// It renders only the focused screen: enough for a screen to be left and removed
type StackProps = DefaultNavigatorOptions<ParamListBase, string | undefined, StackNavigationState<ParamListBase>, object, object, unknown>
  & StackRouterOptions

const StackNavigator = ({children, initialRouteName, ...rest}: StackProps) => {
  const {state, descriptors, NavigationContent} = useNavigationBuilder(StackRouter, {children, initialRouteName, ...rest})
  const focused = state.routes[state.index]
  return <NavigationContent>{focused && descriptors[focused.key]?.render()}</NavigationContent>
}

const Stack = createNavigatorFactory(StackNavigator)()

type Confirm = (() => Promise<boolean>) | undefined

const OrderScreen = ({needsConfirmation, confirm}: {needsConfirmation: boolean, confirm: Confirm}) => {
  useConfirmLeaving(needsConfirmation, confirm)
  return null
}

// Opens the order screen over a home screen, like the app does
const renderLeaving = (confirm: Confirm, needsConfirmation = true) => {
  const navigation = createNavigationContainerRef<ParamListBase>()
  const app = (confirm: Confirm): ReactNode => (
    <BaseNavigationContainer ref={navigation}>
      <Stack.Navigator initialRouteName="home">
        <Stack.Screen name="home">{() => null}</Stack.Screen>
        <Stack.Screen name="order">{() => <OrderScreen needsConfirmation={needsConfirmation} confirm={confirm} />}</Stack.Screen>
      </Stack.Navigator>
    </BaseNavigationContainer>
  )

  const {rerender} = render(app(confirm))
  act(() => navigation.navigate('order'))
  expect(navigation.getCurrentRoute()?.name).toBe('order')

  return {
    tryLeaving: () => act(() => navigation.goBack()),
    currentScreen: () => navigation.getCurrentRoute()?.name,
    changeConfirm: (next: Confirm) => rerender(app(next)),
  }
}

const settle = () => act(() => new Promise((resolve) => setTimeout(resolve)))

describe('useConfirmLeaving', () => {
  afterEach(() => cleanup())

  it('leaves when confirmed', async () => {
    const confirm = vi.fn(async () => true)
    const {tryLeaving, currentScreen} = renderLeaving(confirm)

    tryLeaving()

    await waitFor(() => expect(currentScreen()).toBe('home'))
    expect(confirm).toHaveBeenCalledOnce()
  })

  it('leaves without asking when confirmation is not needed', async () => {
    const confirm = vi.fn(async () => false)
    const {tryLeaving, currentScreen} = renderLeaving(confirm, false)

    tryLeaving()

    await waitFor(() => expect(currentScreen()).toBe('home'))
    expect(confirm).not.toHaveBeenCalled()
  })

  it('stays when not confirmed', async () => {
    const confirm = vi.fn(async () => false)
    const {tryLeaving, currentScreen} = renderLeaving(confirm)

    tryLeaving()
    await settle()

    expect(confirm).toHaveBeenCalledOnce()
    expect(currentScreen()).toBe('order')
  })

  it('asks once while a confirmation is in progress', async () => {
    let answer: (confirmed: boolean) => void = () => {}
    const confirm = vi.fn(() => new Promise<boolean>((resolve) => {
      answer = resolve
    }))
    const {tryLeaving, currentScreen} = renderLeaving(confirm)

    tryLeaving()
    tryLeaving()
    expect(confirm).toHaveBeenCalledOnce()

    answer(true)
    await waitFor(() => expect(currentScreen()).toBe('home'))
  })

  it('asks again after declining', async () => {
    const confirm = vi.fn()
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true)
    const {tryLeaving, currentScreen} = renderLeaving(confirm)

    tryLeaving()
    await settle()
    expect(currentScreen()).toBe('order')

    tryLeaving()
    await waitFor(() => expect(currentScreen()).toBe('home'))
    expect(confirm).toHaveBeenCalledTimes(2)
  })

  it('stays without asking until confirm is available', async () => {
    const {tryLeaving, currentScreen} = renderLeaving(undefined)

    tryLeaving()
    await settle()

    expect(currentScreen()).toBe('order')
  })

  it('asks the latest confirm', async () => {
    const first = vi.fn(async () => false)
    const latest = vi.fn(async () => true)
    const {tryLeaving, currentScreen, changeConfirm} = renderLeaving(first)

    changeConfirm(latest)
    tryLeaving()

    await waitFor(() => expect(currentScreen()).toBe('home'))
    expect(first).not.toHaveBeenCalled()
  })
})
