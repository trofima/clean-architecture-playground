import {redirect} from '@sveltejs/kit'

// URLs matching no page lead to the order list
export const load = () => redirect(307, '/')
