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
    key: 'owner',
    label: 'Owner shown as',
    choices: [
      {value: 'name', label: 'Name'},
      {value: 'initials', label: 'Initials'},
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

/** Grouping, sorting, columns, density and the format of durations of a collection with one view type. */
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

/** From ten fields on the column choice has a search; "st" leaves the fields whose label holds it. */
export const ColumnSearch: Story = {
  render: () => <Menu />,
  play: async ({canvasElement}) => {
    await userEvent.click(within(canvasElement).getByRole('button', {name: 'Display'}))
    const dialog = within(canvasElement.ownerDocument.body).getByRole('dialog')
    await userEvent.type(within(dialog).getByRole('textbox', {name: 'Search columns…'}), 'st')
  },
}

/** A view type without columns: the menu leaves "Columns" out. The format of durations stays, the estimate is a duration. */
export const ViewTypeWithoutColumns: Story = {
  render: () => <Menu viewTypes={['table', 'list', 'cards']} initialState={{viewType: 'list'}} menu={{viewTypes: VIEW_TYPES}} />,
  play: open,
}

/** The view stores decimal hours; no visible field is a duration once the estimate is hidden, and the option goes with it. */
export const DurationFormat: Story = {
  render: () => <Menu initialState={{display: {duration: 'decimal'}}} />,
  play: open,
}

/** An option of the app with the key `duration` takes the place of the built-in one. */
export const DurationOptionOfTheApp: Story = {
  render: () => (
    <Menu
      menu={{
        options: [
          {
            key: 'duration',
            label: 'Times',
            choices: [
              {value: 'decimal', label: 'Industrial hours'},
              {value: 'hm', label: 'Clock time'},
            ],
          },
        ],
      }}
    />
  ),
  play: open,
}
