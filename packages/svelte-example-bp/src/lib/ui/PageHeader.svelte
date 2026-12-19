<script lang="ts">
  import type {Snippet} from 'svelte'
  import svelteLogo from '#lib/assets/svelte-logo.svg'

  let {subtitle, actions}: {subtitle: string, actions: Snippet} = $props()
</script>

<header class="mb-6 flex flex-wrap items-center justify-between gap-4">
  <div class="flex items-center gap-3">
    <img src={svelteLogo} alt="Svelte logo" class="h-10 w-8" />
    <div>
      <h1 class="text-2xl font-bold text-gray-900 dark:text-white">Svelte Example BP</h1>
      <p class="text-sm text-gray-500 dark:text-gray-400">{subtitle}</p>
    </div>
  </div>
  <div class="flex items-center gap-2">{@render actions()}</div>
</header>
