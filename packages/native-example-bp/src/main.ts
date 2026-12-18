import '@awesome.me/webawesome/dist/styles/webawesome.css'
import './app.css'
import './shared/web-awesome.js'
import './services/notifier.js'
import './app-root.js'
import {MockBackend} from './api/mock-backend.js'
import {ShopApi} from './api/shop-api.js'
import {OrderEvents} from './services/order-events.js'
import {Router} from './services/router.js'

const notifier = document.createElement('app-notifier')
document.body.append(notifier)

const app = document.createElement('app-root')
app.services = {
  api: new ShopApi(new MockBackend()),
  router: new Router(window.navigation),
  notifier,
  orderEvents: new OrderEvents(),
}
document.getElementById('app')!.append(app)
