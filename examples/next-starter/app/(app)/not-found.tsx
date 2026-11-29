import { NotFoundState } from '@meimberg/ui'

// What an address of the app that leads nowhere shows, inside the frame of the app, with the way to the start page.
// A server component: `NotFoundState` takes only props that cross to the client.
export default function NotFound() {
  return <NotFoundState />
}
