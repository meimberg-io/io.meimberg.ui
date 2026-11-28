// The toolbar of a list page. All stories share the invented service requests
// of collection-story-data. Below 768 px the toolbar is the search and one
// button that opens a sheet; switch the Storybook viewport to see it.

import type {Meta, StoryObj} from '@storybook/react-vite'
import type {Action} from '../lib/actions'
import {Download, Printer, RefreshCw, Upload} from '../particles/icons'
import {StoryCollection, type StoryCollectionOptions} from './collection-story-data'
import {Toolbar, type ToolbarProps} from './Toolbar'

const meta: Meta<typeof Toolbar> = {
  title: '04 Organisms/Toolbar',
  component: Toolbar,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

const ACTIONS: Action[] = [
  {
    id: 'export',
    label: 'Export',
    icon: Download,
    children: [
      {id: 'export-csv', label: 'As CSV', run: () => {}},
      {id: 'export-xlsx', label: 'As spreadsheet', run: () => {}},
    ],
  },
  {id: 'refresh', label: 'Refresh', icon: RefreshCw, run: () => {}},
  {id: 'import', label: 'Import', icon: Upload, run: () => {}},
  {id: 'print', label: 'Print', icon: Printer, shortcut: 'mod+p', run: () => {}},
]

function Bar({toolbar, width, ...options}: StoryCollectionOptions & {toolbar?: ToolbarProps; width?: number}) {
  return (
    <StoryCollection {...options}>
      <div style={width === undefined ? undefined : {width}}>
        <Toolbar {...toolbar} />
      </div>
    </StoryCollection>
  )
}

/** The four groups in fixed order: filters, display, search, actions (R-01). */
export const Default: Story = {
  render: () => <Bar />,
}

/** The filters the view pins sit in the toolbar and show what is set (R-03). */
export const WithPinnedFilters: Story = {
  render: () => <Bar initialView="open" />,
}

/** Two actions are buttons, the rest sits in the menu. "Export" has sub-actions and opens a menu of them. */
export const WithActions: Story = {
  render: () => <Bar initialView="open" toolbar={{actions: ACTIONS}} />,
}

export const WithoutSearch: Story = {
  render: () => <Bar toolbar={{search: false, actions: ACTIONS.slice(0, 1)}} />,
}

/** The row stays single-line: pinned controls that do not fit are left out and stay reachable through the filter menu, whose button counts them. */
export const Narrow: Story = {
  render: () => <Bar width={620} initialView="open" toolbar={{actions: ACTIONS.slice(0, 1)}} />,
}
