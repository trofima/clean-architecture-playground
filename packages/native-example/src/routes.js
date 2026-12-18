// The app's routes: where each page lives and what its document title is
export const routes = {
  orderList: {
    pattern: new URLPattern({pathname: '/'}),
    title: () => 'Order List',
  },
  order: {
    pattern: new URLPattern({pathname: '/order/:id'}),
    title: ({id}) => `Order #${id}`,
  },
}

// Where URLs matching no route are redirected
export const fallbackUrl = '/'
