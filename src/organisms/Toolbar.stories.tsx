// The toolbar of a list page: a card with one row of controls and, at its foot, a secondary area for what is set and
// for the search. All stories share the invented service requests of collection-story-data. Below 768 px the toolbar is
// the search and one button that opens a sheet; switch the Storybook viewport to see it. A toolbar narrower than its
// row takes the same steps at any window width; `FitsItsOwnWidth` shows them.

import type {Meta, StoryObj} from '@storybook/react-vite'
import type {Action} from '../lib/actions'
import type {FieldDefinition} from '../lib/fields'
import {AppWindow, Download, Headset, Monitor, Printer, RefreshCw, Server, Upload} from '../particles/icons'
import {
  chipServiceRequestFields,
  chipServiceRequestViews,
  serviceRequestFields,
  StoryCollection,
  type ServiceRequest,
  type StoryCollectionOptions,
} from './collection-story-data'
import {Toolbar, type ToolbarProps} from './Toolbar'

const meta: Meta<typeof Toolbar> = {
  title: '06 Organisms/Toolbar',
  component: Toolbar,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

const TEAM_ICONS = {'service-desk': Headset, infrastructure: Server, workplace: Monitor, applications: AppWindow} as const

/** The story fields with the status as chips, a team of one value with icons and a yes/no field as a toggle. */
const familyFields: FieldDefinition<ServiceRequest>[] = serviceRequestFields.map(field => {
  if (field.id === 'status' && field.type === 'select') return {...field, filterAs: 'chips'}
  if (field.id === 'team' && field.type === 'select') {
    return {...field, maxValues: 1, options: field.options.map(option => ({...option, icon: TEAM_ICONS[option.value as keyof typeof TEAM_ICONS]}))}
  }
  return field
})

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

/** The four groups in fixed order: filters, display (an icon button), the magnifier of the search, actions (R-01). */
export const Default: Story = {
  render: () => <Bar />,
}

/**
 * What is set stands in the secondary area of the card: the conditions no pinned control shows, as chips with a cross,
 * a sorting that deviates from the view's, and "Clear all". The area opens with its content and closes without.
 */
export const SetConditionsInTheSecondaryArea: Story = {
  render: () => (
    <Bar
      initialView="open"
      initialState={{filters: [{field: 'status', operator: 'in', values: ['new', 'active']}, {field: 'team', operator: 'in', values: ['workplace']}], sort: [{field: 'cost', direction: 'desc'}]}}
      toolbar={{actions: ACTIONS.slice(0, 1)}}
    />
  ),
}

/**
 * The magnifier opens the search in the secondary area, right-aligned at the card's edge. It stays open while the field
 * has a value or the focus; Escape in an empty field closes it. Here it opens with the term of the state.
 */
export const SearchOpen: Story = {
  render: () => <Bar initialView="open" initialState={{search: 'printer'}} toolbar={{actions: ACTIONS.slice(0, 1)}} />,
}

/** The tags a field of tags holds, in the colour of their vocabulary. */
const TAGS_BY_TEAM: Record<string, string[]> = {
  'service-desk': ['hardware', 'onsite'],
  infrastructure: ['network'],
  workplace: ['hardware'],
  applications: ['software', 'onsite'],
}

const tagFields: FieldDefinition<ServiceRequest>[] = [
  ...familyFields,
  {
    id: 'tags',
    label: 'Tags',
    type: 'multiSelect',
    input: 'tags',
    value: row => TAGS_BY_TEAM[row.team] ?? [],
    options: [
      {value: 'hardware', label: 'Hardware', tint: 'sky'},
      {value: 'network', label: 'Network', tint: 'violet'},
      {value: 'software', label: 'Software', tint: 'olive'},
      {value: 'onsite', label: 'On site', tint: 'sand'},
    ],
  },
]

/** The values of a pinned field of tags stand in the secondary area as removable tags in the colour of their vocabulary. */
export const TagsInTheSecondaryArea: Story = {
  render: () => (
    <Bar
      fields={tagFields}
      views={[]}
      defaults={{pinnedFilters: ['team', 'tags', 'priority']}}
      initialState={{filters: [{field: 'tags', operator: 'in', values: ['hardware', 'onsite']}]}}
    />
  ),
}

/**
 * The quick filters stand in groups by proximity: 5 px between the controls of a group, 16 px and a hairline between
 * groups, no visible caption. In 820 px the groups that do not fit move, from the end and as wholes, into "More filters".
 */
export const GroupsByProximity: Story = {
  render: () => {
    const defaults = {
      pinnedFilters: ['team', 'priority', 'due', 'status', 'billable'],
      quickFilterGroups: [
        {label: 'Choices', fields: ['team', 'priority', 'due']},
        {label: 'Status', fields: ['status']},
        {label: 'Scope', fields: ['billable']},
      ],
    }
    return (
      <div className="flex flex-col gap-4">
        {[1240, 820].map(width => (
          <Bar key={width} width={width} fields={familyFields} views={[]} defaults={defaults} filterCounts toolbar={{'aria-label': `Requests, ${width} px`}} />
        ))}
      </div>
    )
  },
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

/** Quick filters that do not fit into the row move into "More filters" at its end, which counts the conditions they carry (a flush `Count`). */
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

/** A row of chips moves into "More filters" as one item and wraps there. */
export const PinnedFiltersAsChipsNarrow: Story = {
  render: () => <Bar width={640} fields={chipServiceRequestFields} views={chipServiceRequestViews} initialView="open" filterCounts />,
}

/**
 * Quick filters of every form in one toolbar: chips, a menu of one value with icons, a list of values, a date pill and
 * a toggle share one height, radius and type.
 */
export const OneFormForEveryQuickFilter: Story = {
  render: () => <Bar fields={familyFields} views={[]} defaults={{pinnedFilters: ['status', 'team', 'priority', 'due', 'billable']}} filterCounts />,
}

/**
 * `defaults.pinnedFilters`: the views "All" and "Mine" set no list of their own and take the one of the collection;
 * "Urgent" pins its own. A view the user saves from "All" takes the defaults as well.
 */
export const PinnedFiltersOfTheCollection: Story = {
  render: () => (
    <Bar
      fields={familyFields}
      views={[
        {id: 'all', label: 'All requests', readonly: true, state: {}},
        {id: 'urgent', label: 'Urgent', readonly: true, state: {filters: [{field: 'priority', operator: 'in', values: ['urgent']}]}, pinnedFilters: ['owner']},
      ]}
      initialUserViews={[{id: 'view-mine', label: 'Mine', state: {search: 'printer'}}]}
      initialView="view-mine"
      defaults={{pinnedFilters: ['team', 'status', 'billable']}}
    />
  ),
}

/** In the compact density padding and gaps are narrower; the controls keep their size. */
export const Compact: Story = {
  render: () => <Bar initialView="open" initialState={{density: 'compact'}} toolbar={{actions: ACTIONS}} />,
}

/**
 * The quick filters keep to one row beside the filter menu, display, the magnifier and actions. Here three groups of
 * chips share 1240 px with one action: what does not fit moves into "More filters".
 */
export const QuickFiltersInOneRow: Story = {
  render: () => (
    <Bar width={1240} fields={chipServiceRequestFields} views={chipServiceRequestViews} initialView="open" filterCounts toolbar={{actions: ACTIONS.slice(0, 1)}} />
  ),
}

/**
 * A chip group wider than the room of the row moves into "More filters" with the groups after it; in the menu its
 * chips wrap. Here in 900 px.
 */
export const ChipGroupInMoreFilters: Story = {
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
export const QuickFiltersInOneRowCompact: Story = {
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
 * Before a quick filter moves into "More filters", the labels of the actions give way to their icons. In 780 px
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
