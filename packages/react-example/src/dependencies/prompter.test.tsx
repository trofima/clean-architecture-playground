import {MantineProvider} from '@mantine/core'
import {act, cleanup, fireEvent, render, screen} from '@testing-library/react'
import {afterEach, assert, describe, it, vi} from 'vitest'
import {ConfirmationHost} from '@/common/confirmation-host'
import {ReactPrompter} from './prompter'

describe('ReactPrompter', () => {
  afterEach(() => cleanup())

  it('opens confirmation dialog and resolves true on Confirm, false on Cancel, and false on dismiss', async () => {
    const prompter = new ReactPrompter()
    render(
      <MantineProvider>
        <ConfirmationHost prompter={prompter} />
      </MantineProvider>,
    )

    assert.isNull(screen.queryByRole('alertdialog'))

    let confirmPromise!: Promise<boolean>
    act(() => {
      confirmPromise = prompter.confirm('Remove this order?', {type: 'danger'})
    })
    const dialog = await screen.findByRole('alertdialog')
    assert.include(dialog.textContent, 'Remove this order?')
    fireEvent.click(screen.getByRole('button', {name: 'Confirm'}))
    assert.isTrue(await confirmPromise)

    let cancelPromise!: Promise<boolean>
    act(() => {
      cancelPromise = prompter.confirm('Discard changes?', {type: 'warning'})
    })
    await screen.findByRole('alertdialog')
    fireEvent.click(screen.getByRole('button', {name: 'Cancel'}))
    assert.isFalse(await cancelPromise)

    let dismissPromise!: Promise<boolean>
    act(() => {
      dismissPromise = prompter.confirm('Leave page?', {type: 'warning'})
    })
    await screen.findByRole('alertdialog')
    fireEvent.keyDown(document, {key: 'Escape'})
    assert.isFalse(await dismissPromise)
  })

  it('resolves an existing pending confirmation as false when superseded', async () => {
    const prompter = new ReactPrompter()
    const subscriber = vi.fn()
    const unsubscribe = prompter.subscribe(subscriber)

    const first = prompter.confirm('First?', {type: 'danger'})
    assert.equal(prompter.getSnapshot()?.message, 'First?')

    const second = prompter.confirm('Second?', {type: 'warning'})
    assert.isFalse(await first)
    assert.equal(prompter.getSnapshot()?.message, 'Second?')

    prompter.getSnapshot()?.resolve(true)
    assert.isTrue(await second)
    assert.isUndefined(prompter.getSnapshot())

    const callsBeforeUnsub = subscriber.mock.calls.length
    unsubscribe()
    const third = prompter.confirm('Third?', {type: 'warning'})
    prompter.getSnapshot()?.resolve(false)
    await third
    assert.equal(subscriber.mock.calls.length, callsBeforeUnsub)
  })
})
