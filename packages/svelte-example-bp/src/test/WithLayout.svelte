<script lang="ts">
  import type {Component} from 'svelte'
  import Layout from '../routes/+layout.svelte'

  // Renders a page in the app's root layout, as the router does
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let {page: Page, ...props}: {page: Component<any>, [prop: string]: unknown} = $props()
</script>

<Layout>
  <Page {...props} />
</Layout>
