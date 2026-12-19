<script>
  import {Toast, ToastContainer} from 'flowbite-svelte'
  import {ExclamationCircleSolid} from 'flowbite-svelte-icons'

  // Shows the notifier's notifications as toasts, until they are dismissed
  let {notifier} = $props()

  const colors = {error: 'red'}
</script>

<ToastContainer position="bottom-right" class="z-50">
  {#each notifier.notifications as {id, type, message} (id)}
    <Toast
      color={colors[type]}
      role="alert"
      closeAriaLabel="Dismiss"
      bind:toastStatus={
        () => true,
        (shown) => {
          if (!shown) notifier.dismiss(id)
        }
      }
    >
      {#snippet icon()}
        <ExclamationCircleSolid class="h-5 w-5" />
      {/snippet}
      {message}
    </Toast>
  {/each}
</ToastContainer>
