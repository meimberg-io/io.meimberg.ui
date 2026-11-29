import type {Meta, StoryObj} from '@storybook/react-vite'
import {NoAccessState} from './NoAccessState'

const meta: Meta<typeof NoAccessState> = {
  title: '04 Organisms/NoAccessState',
  component: NoAccessState,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'What a route shows when the user is signed in but may not see it: in the content area of the frame for a page or record, or ' +
          '`standalone` as a single card for an app the account is not admitted to. It leads to the start unless the app gives its own actions.',
      },
    },
  },
}
export default meta

type Story = StoryObj<typeof NoAccessState>

/** A page without access, in the content area of the frame. */
export const Default: Story = {}

/** The account is not admitted to the app: alone outside the frame, with signing in again as the way on. */
export const Standalone: Story = {
  args: {
    standalone: true,
    actions: [
      {id: 'other', label: 'Sign in with another account', href: '#sign-in'},
      {id: 'home', label: 'Go to start', href: '#'},
    ],
  },
}
