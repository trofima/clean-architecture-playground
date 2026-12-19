<script lang="ts">
  import {Button, Modal} from 'flowbite-svelte'
  import {ExclamationCircleSolid} from 'flowbite-svelte-icons'
  import type {Confirmation, Question} from './confirmation.svelte.ts'

  // Only Confirm confirms: Cancel, Escape and closing don't
  let {confirmation}: {confirmation: Confirmation} = $props()

  // Kept while the dialog closes, so its text doesn't vanish before it does
  let question = $state.raw<Question>()
  $effect.pre(() => {
    if (confirmation.pending) question = confirmation.pending
  })
</script>

<Modal
  size="xs"
  role="alertdialog"
  aria-labelledby="confirmation-title"
  aria-describedby="confirmation-message"
  bind:open={() => Boolean(confirmation.pending), (open) => {
    if (!open) confirmation.answer(false)
  }}
>
  <div class="text-center">
    <ExclamationCircleSolid class="mx-auto mb-4 h-12 w-12 text-gray-400 dark:text-gray-200" />
    <h3 id="confirmation-title" class="mb-2 text-lg font-semibold text-gray-900 dark:text-white">Please confirm</h3>
    <p id="confirmation-message" class="mb-5 text-gray-500 dark:text-gray-400">{question?.message}</p>
    <Button color={question?.type === 'danger' ? 'red' : 'primary'} class="me-2" onclick={() => confirmation.answer(true)}>
      Confirm
    </Button>
    <Button color="alternative" onclick={() => confirmation.answer(false)}>Cancel</Button>
  </div>
</Modal>
