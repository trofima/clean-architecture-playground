// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
  namespace App {
    interface PageState {
      // The order was opened from the list: closing it goes back there, instead of replacing it with the list
      openedInApp?: boolean
    }
  }
}

export {}
