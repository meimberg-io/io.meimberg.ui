import type {Meta, StoryObj} from '@storybook/react-vite'
import {KpiTile} from './KpiTile'
import {Euro, Gauge, Hourglass, Inbox, ListChecks, ListTodo, Radio, Timer} from '../particles/icons'
import {Grid} from '../particles/Grid'
import {defineFields} from '../lib/fields'
import {FilterRow} from '../organisms/FilterRow'
import {StoryCollection, type ServiceRequest} from '../organisms/collection-story-data'
import {useCollectionContext} from '../hooks/collection-context'

const meta: Meta<typeof KpiTile> = {
  title: '03 Molecules/KpiTile',
  component: KpiTile,
  args: {
    label: 'Completed this week',
    value: 23,
    sublabel: 'of 31',
    sparklineValues: [3, 5, 2, 7, 4, 8, 6, 9],
    delta: {value: 4, direction: 'up', isPositive: true},
    tone: 'neutral',
    variant: 'default',
  },
  argTypes: {
    tone: {control: 'inline-radio', options: ['neutral', 'primary', 'success', 'warning', 'info', 'destructive']},
    variant: {control: 'inline-radio', options: ['default', 'emphasis', 'muted']},
  },
  decorators: [
    Story => (
      <div className="w-[280px]">
        <Story />
      </div>
    ),
  ],
}

export default meta
type Story = StoryObj<typeof KpiTile>

export const Default: Story = {}

export const WithIcon: Story = {
  args: {
    label: 'Projects',
    value: 4,
    sublabel: 'linked',
    icon: Inbox,
    sparklineValues: undefined,
    delta: undefined,
  },
}

export const WithSparklineAndDelta: Story = {
  args: {
    label: 'Active',
    value: 17,
    sublabel: 'running',
    sparklineValues: [2, 4, 3, 6, 5, 7, 8, 10],
    delta: {value: 3, direction: 'up', isPositive: true},
  },
}

export const ToneNeutral: Story = {
  args: {tone: 'neutral', label: 'Neutral'},
}

export const ToneSuccess: Story = {
  args: {
    tone: 'success',
    label: 'Done',
    value: 42,
    delta: {value: 6, direction: 'up', isPositive: true},
  },
}

export const ToneWarning: Story = {
  args: {
    tone: 'warning',
    label: 'Due soon',
    value: 9,
    delta: {value: 2, direction: 'up', isPositive: false},
  },
}

export const ToneDestructive: Story = {
  args: {
    tone: 'destructive',
    label: 'Overdue',
    value: 5,
    delta: {value: 3, direction: 'up', isPositive: false},
  },
}

export const VariantDefault: Story = {
  args: {variant: 'default', label: 'Default'},
}

export const VariantEmphasis: Story = {
  args: {
    variant: 'emphasis',
    tone: 'success',
    label: 'Active',
    value: 17,
    sublabel: 'running',
  },
}

export const VariantMuted: Story = {
  args: {
    variant: 'muted',
    label: 'Done',
    value: 12,
    sublabel: 'projects',
    sparklineValues: [1, 2, 3, 4],
  },
}

export const HeroKpi: Story = {
  name: 'Combo: Icon + Sparkline + Delta + emphasis',
  args: {
    label: 'Open tasks',
    value: 23,
    sublabel: 'open',
    tone: 'warning',
    variant: 'emphasis',
    icon: ListTodo,
    sparklineValues: [10, 12, 9, 14, 16, 18, 20, 23],
    delta: {value: 5, direction: 'up', isPositive: false},
  },
}

export const Flat: Story = {
  args: {
    label: 'Messages',
    value: 7,
    delta: {value: 0, direction: 'flat'},
  },
}

export const NoSparkline: Story = {
  args: {
    label: 'Alerts',
    value: 12,
    sparklineValues: [],
    icon: Radio,
    delta: undefined,
  },
}

export const CustomComparison: Story = {
  name: 'Custom comparison label',
  args: {
    label: 'Revenue',
    value: '€12.4k',
    delta: {value: 8, direction: 'up'},
    labels: {comparison: 'vs. last month'},
  },
}

/** `accentBar` adds a thin bar in the tone colour on the leading edge; without a chip it is the only accent. */
export const AccentBar: Story = {
  args: {
    label: 'Due soon',
    value: 9,
    sublabel: 'tasks',
    tone: 'warning',
    accentBar: true,
    sparklineValues: undefined,
    delta: undefined,
  },
}

export const AccentBarTones: Story = {
  name: 'Accent bar, all tones',
  render: () => (
    <div className="flex flex-col gap-3">
      {(['neutral', 'primary', 'success', 'warning', 'info', 'destructive'] as const).map(tone => (
        <KpiTile key={tone} label={tone} value={12} sublabel="items" tone={tone} accentBar icon={Inbox} />
      ))}
    </div>
  ),
}

const SEGMENTS = [
  {label: 'Done', count: 14, className: 'bg-success'},
  {label: 'In progress', count: 6, className: 'bg-info'},
  {label: 'Open', count: 4, className: 'bg-muted-foreground/40'},
]

/** The app's own passive content, here a segmented bar with its legend. */
function SegmentedBar() {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex h-1.5 gap-0.5 overflow-hidden rounded-full" aria-hidden>
        {SEGMENTS.map(segment => (
          <span key={segment.label} className={segment.className} style={{flexGrow: segment.count}} />
        ))}
      </div>
      <p className="caption text-muted-foreground">{SEGMENTS.map(segment => `${segment.count} ${segment.label.toLowerCase()}`).join(' · ')}</p>
    </div>
  )
}

/** `children` sits under value and delta: the app's own content, e.g. a segmented bar. */
export const WithContent: Story = {
  args: {
    label: 'Tasks this sprint',
    value: 24,
    sublabel: 'planned',
    sparklineValues: undefined,
    delta: undefined,
    children: <SegmentedBar />,
  },
}

export const WithContentAndAccentBar: Story = {
  name: 'Content and accent bar',
  args: {
    label: 'Tasks this sprint',
    value: 24,
    sublabel: 'planned',
    tone: 'info',
    accentBar: true,
    icon: ListTodo,
    sparklineValues: undefined,
    delta: undefined,
    children: <SegmentedBar />,
  },
}

function StatusTiles() {
  const {allRows} = useCollectionContext<ServiceRequest>()
  const count = (status: ServiceRequest['status']) => allRows.filter(row => row.status === status).length
  return (
    <div className="flex flex-col gap-3">
      <KpiTile label="New" value={count('new')} filter={{field: 'status', value: 'new'}} />
      <KpiTile label="In progress" value={count('active')} filter={{field: 'status', value: 'active'}} />
      <KpiTile label="Waiting" value={count('waiting')} tone="warning" filter={{field: 'status', value: 'waiting'}} />
    </div>
  )
}

/**
 * Inside a `CollectionProvider` a tile with `filter` is a toggle for that
 * filter value (R-06): it sets a filter of the toolbar, shows up in the filter
 * row and keeps no state of its own.
 */
export const AsFilter: Story = {
  render: () => (
    <StoryCollection initialState={{filters: [{field: 'status', operator: 'in', values: ['active']}]}}>
      <div className="flex flex-col gap-4">
        <StatusTiles />
        <FilterRow />
      </div>
    </StoryCollection>
  ),
}

function StatusTilesWithAll() {
  const {allRows} = useCollectionContext<ServiceRequest>()
  const count = (status: ServiceRequest['status']) => allRows.filter(row => row.status === status).length
  return (
    <Grid columns={{base: 2, md: 4}} gap="md">
      <KpiTile label="All" value={allRows.length} filter={{field: 'status'}} />
      <KpiTile label="New" value={count('new')} filter={{field: 'status', value: 'new'}} />
      <KpiTile label="In progress" value={count('active')} filter={{field: 'status', value: 'active'}} />
      <KpiTile label="Waiting" value={count('waiting')} tone="warning" filter={{field: 'status', value: 'waiting'}} />
    </Grid>
  )
}

/**
 * A tile whose `filter` names only the field means "all": it is pressed while the field carries no filter, and a
 * click clears every condition on the field. The other tiles of the field set their value as before.
 */
export const AllTile: Story = {
  name: 'As filter with an "all" tile',
  render: () => (
    <StoryCollection initialState={{filters: [{field: 'status', operator: 'in', values: ['active']}]}}>
      <div className="flex flex-col gap-4">
        <StatusTilesWithAll />
        <FilterRow />
      </div>
    </StoryCollection>
  ),
}

interface OrderFigures {
  hoursSold: number
  hoursPlanned: number
  hoursBooked: number
  value: number
}

const ORDER: OrderFigures = {hoursSold: 7200, hoursPlanned: 7800, hoursBooked: 6900, value: 84000}

/** Hours are minutes; the tones follow from the definitions as in a column of the order list. */
const ORDER_FIGURES = defineFields<OrderFigures>([
  {id: 'hoursPlanned', label: 'Hours planned', type: 'duration', tone: (value, order) => (order !== undefined && value > order.hoursSold ? 'warning' : undefined)},
  {id: 'hoursBooked', label: 'Hours booked', type: 'duration'},
  {id: 'hoursLeft', label: 'Hours left', type: 'duration', value: order => order.hoursSold - order.hoursBooked, thresholds: [{to: 0, tone: 'destructive'}]},
  {id: 'value', label: 'Order value', type: 'currency', currency: 'EUR', decimals: 0},
  {
    id: 'utilisation',
    label: 'Utilisation',
    type: 'percent',
    value: order => order.hoursBooked / order.hoursSold,
    thresholds: [
      {from: 0.9, to: 1, tone: 'warning'},
      {from: 1, tone: 'destructive'},
    ],
  },
])

const figure = (id: string) => ORDER_FIGURES.find(field => field.id === id)!

/**
 * With `field` the tile takes label, format and tone from the field definition and its value from `row`: the app
 * needs no switch of its own. A tone colours the value and, with `accentBar`, the bar. `Grid` with `fill="auto-fit"`
 * lets five tiles fill the row.
 */
export const FromFieldDefinition: Story = {
  name: 'From a field definition',
  decorators: [
    Story => (
      <div className="w-[1000px]">
        <Story />
      </div>
    ),
  ],
  render: () => (
    <Grid minItemWidth="9.5rem" fill="auto-fit" gap="md">
      <KpiTile field={figure('hoursPlanned')} row={ORDER} icon={ListChecks} sublabel="of 120:00 sold" accentBar />
      <KpiTile field={figure('hoursBooked')} row={ORDER} icon={Timer} />
      <KpiTile field={figure('hoursLeft')} row={ORDER} icon={Hourglass} />
      <KpiTile field={figure('value')} row={ORDER} icon={Euro} />
      <KpiTile field={figure('utilisation')} row={ORDER} icon={Gauge} accentBar />
    </Grid>
  ),
}

/** In a narrow tile the sublabel moves below the value and keeps its whole text. */
export const NarrowSublabel: Story = {
  name: 'Sublabel in a narrow tile',
  decorators: [
    Story => (
      <div className="flex gap-3">
        <div className="w-[152px]">
          <Story />
        </div>
      </div>
    ),
  ],
  args: {
    label: 'Hours planned',
    value: '130:00',
    sublabel: 'of 120:00 sold',
    tone: 'warning',
    accentBar: true,
    sparklineValues: undefined,
    delta: undefined,
  },
}

const shares = defineFields<{done: number; load: number; quota: number}>([
  {id: 'done', label: 'Done', type: 'percent', display: 'bar', thresholds: [{from: 0.9, tone: 'success'}]},
  {id: 'load', label: 'Team load', type: 'percent', display: 'bar', thresholds: [{from: 1, tone: 'destructive'}, {from: 0.85, to: 1, tone: 'warning'}]},
  {id: 'quota', label: 'Billable share', type: 'percent', basis: 'percent', display: 'bar'},
])
const SHARES = {done: 0.94, load: 1.12, quota: 62}

/** A `percent` field with `display: 'bar'` adds its bar under the value, filled by the share in the tone of the value. */
export const PercentAsBar: Story = {
  name: 'Percent field as a bar',
  decorators: [
    Story => (
      <div className="w-[720px]">
        <Story />
      </div>
    ),
  ],
  render: () => (
    <Grid minItemWidth="12rem" fill="auto-fit" gap="md">
      {shares.map(field => (
        <KpiTile key={field.id} field={field} row={SHARES} />
      ))}
    </Grid>
  ),
}

/**
 * With `href` the whole tile is a link through the link component of the providers, e.g. an overview whose figures
 * lead to their lists. Pointer, hover and focus ring are those of a tile of a list; a tile either filters or links.
 */
export const AsLink: Story = {
  name: 'As a link',
  decorators: [
    Story => (
      <div className="w-[720px]">
        <Story />
      </div>
    ),
  ],
  render: () => (
    <Grid minItemWidth="12rem" fill="auto-fit" gap="md">
      <KpiTile label="Inbox" value={68} sublabel="unread" icon={Inbox} tone="info" href="#inbox" />
      <KpiTile label="Due today" value={7} icon={ListTodo} tone="warning" accentBar href="#tasks" />
      <KpiTile label="Booked" value="31.5 h" icon={Timer} sparklineValues={[3, 5, 4, 8, 6, 9, 7]} href="#times" />
    </Grid>
  ),
}
