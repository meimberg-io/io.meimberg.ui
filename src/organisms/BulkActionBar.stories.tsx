// The selection bar of a list page. All stories share the invented service
// requests of collection-story-data.

import type {Meta, StoryObj} from '@storybook/react-vite'
import type {Action} from '../lib/actions'
import {Archive, DeleteIcon, Download, Tag, UserPlus} from '../particles/icons'
import {BulkActionBar} from './BulkActionBar'
import {PRIORITY_OPTIONS, StoryCollection, type ServiceRequest, type StoryCollectionOptions} from './collection-story-data'

const meta: Meta<typeof BulkActionBar> = {
  title: '06 Organisms/BulkActionBar',
  component: BulkActionBar,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

const SELECTION = ['SR-2002', 'SR-2005', 'SR-2009']

function bulkActions(rows: ServiceRequest[]): Action[] {
  return [
    {id: 'assign', label: 'Assign', icon: UserPlus, run: () => {}},
    {
      id: 'label',
      label: 'Set priority',
      icon: Tag,
      children: PRIORITY_OPTIONS.map(option => ({id: `priority-${option.value}`, label: option.label, run: () => {}})),
    },
    {id: 'export', label: 'Export', icon: Download, run: () => {}},
    {id: 'archive', label: 'Archive', icon: Archive, disabled: rows.some(row => row.status !== 'done') ? 'Only done requests can be archived' : false, run: () => {}},
    {id: 'delete', label: 'Delete', icon: DeleteIcon, tone: 'destructive', run: () => {}},
  ]
}

function Bar({width, ...options}: StoryCollectionOptions & {width?: number}) {
  return (
    <StoryCollection {...options}>
      <div className="flex min-h-[120px] flex-col justify-end" style={width === undefined ? undefined : {width}}>
        <BulkActionBar<ServiceRequest> actions={bulkActions} />
      </div>
    </StoryCollection>
  )
}

/** Nothing is selected: the bar does not appear (R-11). */
export const NoSelection: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <p className="body-sm text-muted-foreground">Without a selection the bar does not appear.</p>
      <Bar />
    </div>
  ),
}

/** "Set priority" has sub-actions: as a button it opens a menu of them, in the overflow menu it is a submenu. */
export const Selected: Story = {
  render: () => <Bar initialSelection={SELECTION} />,
}

/** Actions that do not fit move into the menu; "Clear selection" always stays. */
export const Narrow: Story = {
  render: () => <Bar width={520} initialSelection={SELECTION} />,
}

/** In the compact density of the collection the bar is lower and its buttons one step smaller. */
export const Compact: Story = {
  render: () => <Bar initialSelection={SELECTION} initialState={{density: 'compact'}} />,
}
