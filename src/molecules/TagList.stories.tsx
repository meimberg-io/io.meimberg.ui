// The keywords of a record in one line: invented vocabulary.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {TagList} from './TagList'

const meta: Meta<typeof TagList> = {
  title: '05 Molecules/TagList',
  component: TagList,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

/** Each tag in the tint of its vocabulary. */
export const Default: Story = {
  args: {tags: [{label: 'Call', tint: 'sky'}, {label: 'Short', tint: 'olive'}]},
}

/** Beyond `max` the rest is counted, its names in the tooltip. */
export const WithRest: Story = {
  args: {
    tags: [
      {label: 'Call', tint: 'sky'},
      {label: 'Short', tint: 'olive'},
      {label: 'Marker', tint: 'plum'},
      {label: 'External', tint: 'sand'},
      {label: 'Draft'},
    ],
  },
}

/** Without a tint a tag is neutral. */
export const Neutral: Story = {args: {tags: [{label: 'Imported'}, {label: 'Draft'}]}}
