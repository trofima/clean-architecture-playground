import {createFileRoute, redirect} from '@tanstack/react-router'

// Any other URL shows the order list
export const Route = createFileRoute('/$')({
  beforeLoad: () => {
    throw redirect({to: '/', replace: true})
  },
})
