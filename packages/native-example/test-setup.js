// Gives mocha a DOM (happy-dom) so Lit runs for real; `lit` is resolved to its browser build (see .mocharc.json)
import {GlobalRegistrator} from '@happy-dom/global-registrator'

GlobalRegistrator.register()
