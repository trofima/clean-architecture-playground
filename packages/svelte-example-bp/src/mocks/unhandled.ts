import type {UnhandledFrameHandle} from 'msw'

// A request to the backend that no handler answers fails the test: anything else (the app's own modules) goes on
export const onUnhandledFrame: UnhandledFrameHandle = ({frame, defaults}) => {
  const {request} = frame.data as {request?: Request}
  if (request && new URL(request.url).pathname.startsWith('/api/')) defaults.error()
}
