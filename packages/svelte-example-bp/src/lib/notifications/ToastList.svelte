<script lang="ts">
  import {Toast, ToastContainer} from 'flowbite-svelte'
  import {ExclamationCircleSolid} from 'flowbite-svelte-icons'
  import type {Toasts} from './toasts.svelte.ts'

  let {toasts}: {toasts: Toasts} = $props()
</script>

<ToastContainer position="bottom-right" class="z-50">
  {#each toasts.items as {id, message} (id)}
    <Toast
      color="red"
      role="alert"
      closeAriaLabel="Dismiss"
      bind:toastStatus={() => true, (shown) => {
        if (!shown) toasts.dismiss(id)
      }}
    >
      {#snippet icon()}
        <ExclamationCircleSolid class="h-5 w-5" />
      {/snippet}
      {message}
    </Toast>
  {/each}
</ToastContainer>
