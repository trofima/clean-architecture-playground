<script>
  import {Button, Modal} from 'flowbite-svelte'
  import {ExclamationCircleSolid} from 'flowbite-svelte-icons'

  // Shows the confirmation the notifier waits an answer to. Only Confirm confirms: Cancel, Escape and closing don't.
  let {notifier} = $props()

  // Kept while the dialog closes, so its text doesn't vanish before it does
  let confirmation = $state.raw()
  $effect.pre(() => {
    if (notifier.confirmation) confirmation = notifier.confirmation
  })
</script>

<Modal
  size="xs"
  role="alertdialog"
  aria-labelledby="confirmation-title"
  aria-describedby="confirmation-message"
  bind:open={
    () => Boolean(notifier.confirmation),
    (open) => {
      if (!open) notifier.answer(false)
    }
  }
>
  <div class="text-center">
    <ExclamationCircleSolid class="mx-auto mb-4 h-12 w-12 text-gray-400 dark:text-gray-200" />
    <h3 id="confirmation-title" class="mb-2 text-lg font-semibold text-gray-900 dark:text-white">Please confirm</h3>
    <p id="confirmation-message" class="mb-5 text-gray-500 dark:text-gray-400">{confirmation?.message}</p>
    <Button color={confirmation?.type === 'danger' ? 'red' : 'primary'} class="me-2" onclick={() => notifier.answer(true)}>
      Confirm
    </Button>
    <Button color="alternative" onclick={() => notifier.answer(false)}>Cancel</Button>
  </div>
</Modal>
