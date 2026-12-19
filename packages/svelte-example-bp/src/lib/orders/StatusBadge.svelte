<script lang="ts">
  import {Badge} from 'flowbite-svelte'
  import {CheckCircleSolid, ClockSolid} from 'flowbite-svelte-icons'
  import type {FulfillmentStatus, PaymentStatus} from '#lib/api/schemas.ts'

  let {status}: {status: PaymentStatus | FulfillmentStatus} = $props()

  // Done statuses read as success, the rest as still pending
  const done = $derived(status === 'paid' || status === 'fulfilled')
</script>

<Badge color={done ? 'green' : 'yellow'} class="gap-1 capitalize">
  {#if done}
    <CheckCircleSolid class="h-3 w-3" />
  {:else}
    <ClockSolid class="h-3 w-3" />
  {/if}
  {status}
</Badge>
