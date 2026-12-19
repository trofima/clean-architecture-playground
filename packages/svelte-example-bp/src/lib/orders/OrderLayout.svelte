<script lang="ts">
  import type {Snippet} from 'svelte'
  import {Button, Card} from 'flowbite-svelte'
  import {ArrowLeftOutline} from 'flowbite-svelte-icons'
  import PageHeader from '#lib/ui/PageHeader.svelte'

  interface Props {
    backDisabled?: boolean
    saveDisabled?: boolean
    saving?: boolean
    onback?: () => void
    onsave?: () => void
    children: Snippet
  }

  let {backDisabled = false, saveDisabled = true, saving = false, onback, onsave, children}: Props = $props()

  // Saved by the app, not posted by the browser
  const submit = (event: SubmitEvent) => {
    event.preventDefault()
    onsave?.()
  }
</script>

<!-- A form, so Enter in a field saves, as the Save button does -->
<form class="mx-auto max-w-3xl px-4 py-8" onsubmit={submit}>
  <PageHeader subtitle="Order Details">
    {#snippet actions()}
      <Button type="button" color="alternative" disabled={backDisabled} onclick={onback}>
        <ArrowLeftOutline class="me-2 h-4 w-4" />
        Back
      </Button>
      <Button type="submit" disabled={saveDisabled} loading={saving}>
        {saving ? 'Saving...' : 'Save'}
      </Button>
    {/snippet}
  </PageHeader>
  <Card size="xl" class="p-6">
    {@render children()}
  </Card>
</form>
