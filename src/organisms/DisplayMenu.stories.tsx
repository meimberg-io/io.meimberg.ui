// The display menu of the toolbar. All stories share the invented service
// requests of collection-story-data.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {userEvent, within} from 'storybook/test'
import {LayoutGrid, List, Table} from '../particles/icons'
import {StoryCollection, type StoryCollectionOptions} from './collection-story-data'
import {DisplayMenu, type DisplayMenuProps} from './DisplayMenu'

const meta: Meta<typeof DisplayMenu> = {
  title: '04 Organisms/DisplayMenu',
  component: DisplayMenu,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

const VIEW_TYPES: DisplayMenuProps['viewTypes'] = [
  {key: 'table', label: 'Table', icon: Table},
  {key: 'list', label: 'List', icon: List},
  {key: 'cards', label: 'Cards', icon: LayoutGrid},
]

const OPTIONS: DisplayMenuProps['options'] = [
  {
    key: 'duration',
    label: 'Durations',
    choices: [
      {value: 'hm', label: 'Hours and minutes'},
      {value: 'decimal', label: 'Decimal hours'},
    ],
  },
]

function Menu({menu, ...options}: StoryCollectionOptions & {menu?: DisplayMenuProps}) {
  return (
    <StoryCollection {...options}>
      <div className="min-h-[640px]">
        <DisplayMenu {...menu} />
      </div>
    </StoryCollection>
  )
}

const open: Story['play'] = async ({canvasElement}) => {
  await userEvent.click(within(canvasElement).getByRole('button', {name: 'Display'}))
}

export const Default: Story = {
  render: () => <Menu />,
}

/** Grouping, sorting, columns and density of a collection with one view type. */
export const Open: Story = {
  render: () => <Menu initialView="open" />,
  play: open,
}

/** Several view types, two sort levels, hidden columns and a display option of the app. */
export const WithViewTypesAndOptions: Story = {
  render: () => (
    <Menu
      viewTypes={['table', 'list', 'cards']}
      initialState={{
        grouping: 'status',
        sort: [
          {field: 'due', direction: 'asc'},
          {field: 'cost', direction: 'desc'},
        ],
        columns: ['id', 'title', 'status', 'owner', 'due', 'cost'],
        density: 'compact',
      }}
      menu={{viewTypes: VIEW_TYPES, options: OPTIONS}}
    />
  ),
  play: open,
}
