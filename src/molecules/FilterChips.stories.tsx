// A pinned filter as a row of toggle chips. All stories share the invented
// service requests; the fields ask for chips with `filterAs: 'chips'`.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {UiI18nProvider} from '../i18n/context'
import {de} from '../i18n/de'
import type {FieldDefinition} from '../lib/fields'
import {CircleCheck, Star, CircleDashed, CircleDot, CirclePause, CirclePlay} from '../particles/icons'
import {chipServiceRequestFields, serviceRequestFields, StoryCollection, type ServiceRequest, type StoryCollectionOptions} from '../organisms/collection-story-data'
import {FilterChips, type FilterChipsProps} from './FilterChips'
import {FilterRow} from './FilterRow'

const meta: Meta<typeof FilterChips> = {
  title: '05 Molecules/FilterChips',
  component: FilterChips,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

const STATUS_ICONS = {new: CircleDashed, planned: CircleDot, active: CirclePlay, waiting: CirclePause, done: CircleCheck} as const

/** The chip fields with an icon per status. */
const iconStatusFields: FieldDefinition<ServiceRequest>[] = chipServiceRequestFields.map(field =>
  field.id === 'status' && field.type === 'select'
    ? {...field, options: field.options.map(option => ({...option, icon: STATUS_ICONS[option.value as keyof typeof STATUS_ICONS]}))}
    : field,
)

/** The chips above the filter row, which reads the same condition in words. */
function Chips({chips, width, ...options}: StoryCollectionOptions & {chips: FilterChipsProps[]; width?: number}) {
  return (
    <StoryCollection fields={chipServiceRequestFields} {...options}>
      <div className="flex flex-col gap-3" style={width === undefined ? undefined : {width}}>
        <div className="flex flex-wrap items-center gap-3">
          {chips.map(props => (
            <FilterChips key={props.field} {...props} />
          ))}
        </div>
        <FilterRow />
      </div>
    </StoryCollection>
  )
}

/** One toggle per option of a choice. A click writes an ordinary "is one of" condition. */
export const Choice: Story = {
  render: () => <Chips chips={[{field: 'status'}]} />,
}

/** The chips show the filter of the state: here the view "Open" with four of five statuses. */
export const ChoiceWithFilter: Story = {
  render: () => <Chips initialView="open" chips={[{field: 'status'}]} />,
}

/** With `filterCounts` each chip shows the rows behind it. A pressed chip leaves the numbers of the others in place. */
export const WithCounts: Story = {
  render: () => <Chips filterCounts initialState={{filters: [{field: 'status', operator: 'in', values: ['new']}]}} chips={[{field: 'status'}]} />,
}

/** A yes/no field that asks for chips (`filterAs: 'chips'`): a yes and a no chip that exclude each other. */
export const YesNo: Story = {
  render: () => <Chips filterCounts chips={[{field: 'billable'}]} />,
}

/** A yes/no field without `filterAs: 'chips'` is one toggle named by the field: pressed, it keeps the billable requests. */
export const Toggle: Story = {
  render: () => <Chips fields={serviceRequestFields} views={[]} filterCounts chips={[{field: 'billable'}]} />,
}

/** `filterAs: 'icon'`: the same toggle as the icon of the field alone; its label is the tooltip and the accessible name. */
export const IconToggle: Story = {
  render: () => (
    <Chips
      fields={serviceRequestFields.map(field => (field.id === 'billable' && field.type === 'boolean' ? {...field, icon: Star, filterAs: 'icon' as const} : field))}
      views={[]}
      chips={[{field: 'billable'}]}
    />
  ),
}

/** The status with an icon per option: the icon stands before the label of each chip, in the tone of its option. */
export const WithIcons: Story = {
  render: () => <Chips fields={iconStatusFields} filterCounts chips={[{field: 'status'}]} />,
}

/** A date field offers its `filterChips`; one of them is set at a time. */
export const DatePresets: Story = {
  render: () => <Chips filterCounts initialState={{filters: [{field: 'due', operator: 'lt', values: ['@today']}]}} chips={[{field: 'due'}]} />,
}

/** A person field offers the people the rows carry. */
export const People: Story = {
  render: () => <Chips filterCounts chips={[{field: 'owner'}]} />,
}

/** Several pinned filters side by side, as the toolbar shows them. */
export const SideBySide: Story = {
  render: () => <Chips filterCounts chips={[{field: 'status'}, {field: 'billable'}, {field: 'due'}]} />,
}

/** In server mode the app passes the numbers by filter value; a chip without one shows none. */
export const CountsFromTheServer: Story = {
  render: () => (
    <Chips
      mode="server"
      total={1240}
      filterCounts={{status: {new: 212, planned: 96, active: 1, waiting: 48}, due: {overdue: 31, today: 4, thisWeek: 27, none: 12}}}
      chips={[{field: 'status'}, {field: 'due'}]}
    />
  ),
}

/** `wrap` and `showLabel`: the form of a narrow place such as the sheet of the toolbar on a phone. */
export const WrappingWithLabel: Story = {
  render: () => <Chips width={320} filterCounts chips={[{field: 'status', wrap: true, showLabel: true}]} />,
}

/** A field that does not ask for chips renders the pill that opens its editor. */
export const FallbackToThePill: Story = {
  render: () => <Chips chips={[{field: 'team'}]} />,
}

export const German: Story = {
  render: () => (
    <UiI18nProvider {...de}>
      <Chips filterCounts chips={[{field: 'due'}, {field: 'billable'}]} />
    </UiI18nProvider>
  ),
}

/** "Overdue" combines with one period: together they are the one condition "on or before the end of that period". */
export const OverdueAndToday: Story = {
  render: () => <Chips filterCounts initialState={{filters: [{field: 'due', operator: 'lte', values: ['@today']}]}} chips={[{field: 'due'}]} />,
}

/**
 * The view filters "not billable". Pressing the chip shows the billable rows; switching it off returns to the
 * condition of the view instead of showing both, and the view is unchanged again.
 */
export const ReturnsToTheView: Story = {
  render: () => (
    <Chips
      views={[{id: 'unbilled', label: 'Not billable', readonly: true, state: {filters: [{field: 'billable', operator: 'is', values: ['false']}]}}]}
      filterCounts
      chips={[{field: 'billable'}]}
    />
  ),
}

/** The chip fields with a yes/no field that filters "Yes" only and a status of at most two values. */
const limitedFields: FieldDefinition<ServiceRequest>[] = chipServiceRequestFields.map(field =>
  field.id === 'billable'
    ? {...field, filterValues: ['true']}
    : field.id === 'status'
      ? {...field, maxValues: 2}
      : field.id === 'priority'
        ? {...field, filterWhen: 'matches'}
        : field,
)

/** `filterValues` and `maxValues`: one chip for the yes/no field, and the other statuses wait while two are pressed. */
export const LimitedValues: Story = {
  render: () => (
    <Chips
      fields={limitedFields}
      filterCounts
      initialState={{filters: [{field: 'status', operator: 'in', values: ['new', 'active']}]}}
      chips={[{field: 'status'}, {field: 'billable'}]}
    />
  ),
}

/** `filterWhen: 'matches'`: among the requests about toner none is urgent, so the chip "Urgent" is left out instead of showing 0. */
export const OnlyChipsWithRows: Story = {
  render: () => <Chips fields={limitedFields} filterCounts initialState={{search: 'toner'}} chips={[{field: 'priority'}]} />,
}
