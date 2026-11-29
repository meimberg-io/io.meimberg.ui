// The toolbar of a list page. All stories share the invented service requests
// of collection-story-data. Below 768 px the toolbar is the search and one
// button that opens a sheet; switch the Storybook viewport to see it. A
// toolbar narrower than its first row takes the same steps at any window
// width; `FitsItsOwnWidth` shows them.

import type {Meta, StoryObj} from '@storybook/react-vite'
import type {Action} from '../lib/actions'
import type {FieldDefinition} from '../lib/fields'
import {Download, Printer, RefreshCw, Upload} from '../particles/icons'
import {chipServiceRequestFields, chipServiceRequestViews, StoryCollection, type ServiceRequest, type StoryCollectionOptions} from './collection-story-data'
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

/** Pinned controls that do not fit into two rows are left out and stay reachable through the filter menu, whose button counts them. */
export const Narrow: Story = {
  render: () => <Bar width={620} initialView="open" toolbar={{actions: ACTIONS.slice(0, 1)}} />,
}

/**
 * The toolbar follows its own width, not the window's: from top to bottom the action buttons show their labels, then
 * only their icons, named by the label that is also their tooltip, then move into the menu of actions, and last the
 * toolbar takes its narrow form. Nothing sticks out of its frame.
 */
export const FitsItsOwnWidth: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {[720, 560, 520, 420].map(width => (
        <Bar key={width} width={width} toolbar={{actions: ACTIONS.slice(1), 'aria-label': `Requests, ${width} px`}} />
      ))}
    </div>
  ),
}

/** A pinned field with `filterAs: 'chips'` stands as a row of toggles; "Team" does not ask for it and stays a pill. */
export const PinnedFiltersAsChips: Story = {
  render: () => <Bar fields={chipServiceRequestFields} views={chipServiceRequestViews} />,
}

/** With `filterCounts` every chip shows the rows behind it, counted without the filter on its own field. */
export const PinnedFiltersAsChipsWithCounts: Story = {
  render: () => <Bar fields={chipServiceRequestFields} views={chipServiceRequestViews} initialView="open" filterCounts />,
}

/** A row of chips wraps and overflows as one item: what does not fit into two rows moves behind the filter menu. */
export const PinnedFiltersAsChipsNarrow: Story = {
  render: () => <Bar width={640} fields={chipServiceRequestFields} views={chipServiceRequestViews} initialView="open" filterCounts />,
}

/** In the compact density padding and gaps are narrower; the controls keep their size. */
export const Compact: Story = {
  render: () => <Bar initialView="open" initialState={{density: 'compact'}} toolbar={{actions: ACTIONS}} />,
}

/**
 * The pinned filters flow into a second row before one of them moves behind the filter menu; the filter menu,
 * display, search and actions stay on the first row. Here three groups of chips share 1240 px with the search and
 * one action: the first group fills row one, the other two share row two.
 */
export const PinnedFiltersInTwoRows: Story = {
  render: () => (
    <Bar width={1240} fields={chipServiceRequestFields} views={chipServiceRequestViews} initialView="open" filterCounts toolbar={{actions: ACTIONS.slice(0, 1)}} />
  ),
}

/**
 * A chip group wider than a row breaks between its chips and takes whole rows. In 900 px the status chips take both
 * rows; the two groups after them move behind the filter menu, whose button counts them.
 */
export const ChipGroupWiderThanARow: Story = {
  render: () => (
    <Bar width={900} fields={chipServiceRequestFields} views={chipServiceRequestViews} initialView="open" filterCounts toolbar={{actions: ACTIONS.slice(0, 1)}} />
  ),
}

/**
 * A yes/no field shown as chips: a yes and a no chip that exclude each other, named by the field's group. The view
 * filters `is false`, so "No" is pressed; releasing "Yes" returns to it.
 */
export const PinnedYesNoChips: Story = {
  render: () => <Bar fields={chipServiceRequestFields} views={chipServiceRequestViews} initialView="not-billable" filterCounts />,
}

/** The same rule in the compact density. */
export const PinnedFiltersInTwoRowsCompact: Story = {
  render: () => (
    <Bar
      width={1240}
      fields={chipServiceRequestFields}
      views={chipServiceRequestViews}
      initialView="open"
      initialState={{density: 'compact'}}
      filterCounts
      toolbar={{actions: ACTIONS.slice(0, 1)}}
    />
  ),
}

/**
 * Before a pinned filter moves behind the filter menu, the labels of the actions give way to their icons. In 780 px
 * the three pinned filters keep their place beside the icons; in 1080 px the labels come back.
 */
export const LabelsGiveWayToFilters: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {[1080, 780].map(width => (
        <Bar key={width} width={width} initialView="open" toolbar={{actions: ACTIONS.slice(1), 'aria-label': `Requests, ${width} px`}} />
      ))}
    </div>
  ),
}

/** With `showCount` the number of matches stands before the search: "48 of 60" while the view filters the rows. */
export const WithMatchCount: Story = {
  render: () => <Bar initialView="open" toolbar={{showCount: true, actions: ACTIONS.slice(0, 2)}} />,
}

/** The chip fields with a priority filter that stands only while the rows hold an urgent request (`filterWhen`). */
const whenUrgentFields: FieldDefinition<ServiceRequest>[] = chipServiceRequestFields.map(field =>
  field.id === 'priority' ? {...field, filterWhen: ({rows}) => rows.some(row => row.priority === 'urgent')} : field,
)

/** A pinned filter with `filterWhen`: no request about toner is urgent, so the priority chips stand back; the filter menu still offers the field. */
export const PinnedFilterOnlyWithRows: Story = {
  render: () => (
    <Bar
      fields={whenUrgentFields}
      views={chipServiceRequestViews}
      initialView="by-owner"
      initialState={{search: 'toner'}}
    />
  ),
}
