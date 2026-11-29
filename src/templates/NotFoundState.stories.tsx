import type {Meta, StoryObj} from '@storybook/react-vite'
import {NotFoundState} from './NotFoundState'

const meta: Meta<typeof NotFoundState> = {
  title: '07 Templates/NotFoundState',
  component: NotFoundState,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'What a route shows when its page or record does not exist, the sibling of `RouteErrorState`: in the content area of the frame ' +
          '(the `not-found.tsx` of the app’s route group) or `standalone` as a single card outside it. It leads to the start (`homeHref`) ' +
          'unless the app gives its own actions; its props cross from a server component.',
      },
    },
  },
}
export default meta

type Story = StoryObj<typeof NotFoundState>

/** In the content area of the frame. */
export const Default: Story = {}

/** A record that is gone: the way back to its list instead of the start. */
export const BackToTheList: Story = {
  args: {actions: [{id: 'tickets', label: 'Back to the tickets', href: '#tickets'}, {id: 'home', label: 'Go to start', href: '#'}]},
}

/** Alone outside the frame, e.g. the root `not-found.tsx`. */
export const Standalone: Story = {
  args: {standalone: true},
}
