import type {Meta, StoryObj} from '@storybook/react-vite'
import {KpiTile} from './KpiTile'
import {Inbox, ListTodo, Radio} from '../particles/icons'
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
