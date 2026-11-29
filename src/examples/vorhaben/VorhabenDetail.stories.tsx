// The detail page of an undertaking in the frame of the invented application:
// once on a wide and once on a narrow screen. The list of undertakings opens
// it from a tile.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {VorhabenDetail} from './VorhabenDetail'

const meta: Meta<typeof VorhabenDetail> = {
  title: '06 Beispiele/Vorhaben-Detail',
  component: VorhabenDetail,
  parameters: {layout: 'fullscreen'},
}
export default meta

type Story = StoryObj<typeof meta>

// Nine objectives and four linked lists; progress and weight of an objective change through the actions of its row.
export const Default: Story = {
  args: {undertakingId: 'v-01'},
}

// Below `lg` the two child collections stand one below the other, and each row puts its marks under its title.
export const Narrow: Story = {
  args: {undertakingId: 'v-01'},
  globals: {viewport: {value: 'mobile1', isRotated: false}},
}
