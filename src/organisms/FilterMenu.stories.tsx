// The filter menu of the toolbar and the pinned filter control. All stories
// share the invented service requests of collection-story-data.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {userEvent, within} from 'storybook/test'
import {dependentServiceRequestFields, recordServiceRequestFields, StoryCollection, type StoryCollectionOptions} from './collection-story-data'
import {FilterChips} from './FilterChips'
import {FilterControl, FilterMenu} from './FilterMenu'

const meta: Meta<typeof FilterMenu> = {
  title: '04 Organisms/FilterMenu',
  component: FilterMenu,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

function Menu(options: StoryCollectionOptions) {
  return (
    <StoryCollection {...options}>
      <div className="min-h-[420px]">
        <FilterMenu />
      </div>
    </StoryCollection>
  )
}

async function openMenu(canvasElement: HTMLElement) {
  await userEvent.click(within(canvasElement).getByRole('button', {name: /^Filter/}))
  return within(canvasElement.ownerDocument.body)
}

export const Default: Story = {
  render: () => <Menu />,
}

/** The toolbar had no room for two pinned controls: the button says so beside the count of active conditions (R-03). */
export const WithHiddenPinnedFilters: Story = {
  render: () => (
    <StoryCollection initialView="open">
      <FilterMenu hiddenPinned={2} />
    </StoryCollection>
  ),
}

/** The list of filterable fields; with more than eight it can be searched. */
export const Open: Story = {
  render: () => <Menu initialView="open" />,
  play: async ({canvasElement}) => {
    await openMenu(canvasElement)
  },
}

/** A choice field: several values at once (R-05). */
export const ChoiceEditor: Story = {
  render: () => <Menu initialView="open" />,
  play: async ({canvasElement}) => {
    const body = await openMenu(canvasElement)
    await userEvent.click(await body.findByRole('button', {name: /^Status/}))
  },
}

/** A date field: the presets and a range picker. */
export const DateEditor: Story = {
  render: () => <Menu initialView="due-this-week" />,
  play: async ({canvasElement}) => {
    const body = await openMenu(canvasElement)
    await userEvent.click(await body.findByRole('button', {name: /^Due/}))
  },
}

/** A numeric field with "between": two bounds. */
export const RangeEditor: Story = {
  render: () => <Menu initialState={{filters: [{field: 'cost', operator: 'between', values: ['250', '1200']}]}} />,
  play: async ({canvasElement}) => {
    const body = await openMenu(canvasElement)
    await userEvent.click(await body.findByRole('button', {name: /^Cost/}))
  },
}

/** A person field: the candidates come from the field's `loadOptions`. */
export const ReferenceEditor: Story = {
  render: () => <Menu />,
  play: async ({canvasElement}) => {
    const body = await openMenu(canvasElement)
    await userEvent.click(await body.findByRole('button', {name: /^Owner/}))
    await body.findByRole('checkbox', {name: 'Ada Brandt'})
  },
}

/** The owner depends on the team: it is listed, but locked with a hint until a team is set (R-04). */
export const DependentField: Story = {
  render: () => <Menu fields={dependentServiceRequestFields} />,
  play: async ({canvasElement}) => {
    await openMenu(canvasElement)
  },
}

/** Rich text is filtered by the text it reads: "contains" never matches the Markdown around it. */
export const RichTextEditor: Story = {
  render: () => <Menu fields={recordServiceRequestFields} views={[]} initialState={{filters: [{field: 'notes', operator: 'contains', values: ['bill the hours']}]}} />,
  play: async ({canvasElement}) => {
    const body = await openMenu(canvasElement)
    await userEvent.click(await body.findByRole('button', {name: /^Notes/}))
  },
}

/** Files are filtered by whether there are any: the two conditions are the choice itself. */
export const FilesEditor: Story = {
  render: () => <Menu fields={recordServiceRequestFields} views={[]} />,
  play: async ({canvasElement}) => {
    const body = await openMenu(canvasElement)
    await userEvent.click(await body.findByRole('button', {name: /^Files/}))
  },
}

/** The category depends on the team: once a team is set it lists only that team's categories (R-04). */
export const DependentChoice: Story = {
  render: () => <Menu fields={recordServiceRequestFields} views={[]} initialState={{filters: [{field: 'team', operator: 'in', values: ['workplace']}]}} />,
  play: async ({canvasElement}) => {
    const body = await openMenu(canvasElement)
    await userEvent.click(await body.findByRole('button', {name: /^Category/}))
  },
}

/**
 * The category shown as pinned chips depends on the team: locked while no team is set, then narrowed to that
 * team's categories; a team excluded with "is none of" selects nothing and leaves every category (R-04).
 */
export const DependentChips: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {[
        {label: 'No team set', filters: []},
        {label: 'Team is Workplace', filters: [{field: 'team', operator: 'in' as const, values: ['workplace']}]},
        {label: 'Team is none of Workplace', filters: [{field: 'team', operator: 'notIn' as const, values: ['workplace']}]},
      ].map(({label, filters}) => (
        <div key={label} className="flex flex-col gap-1.5">
          <span className="caption text-muted-foreground">{label}</span>
          <StoryCollection fields={recordServiceRequestFields} views={[]} initialState={{filters}}>
            <FilterChips field="category" wrap />
          </StoryCollection>
        </div>
      ))}
    </div>
  ),
}

function Controls(options: StoryCollectionOptions) {
  return (
    <StoryCollection {...options}>
      <div className="flex min-h-[320px] items-start gap-2">
        <FilterControl field="status" />
        <FilterControl field="team" />
        <FilterControl field="owner" />
        <FilterControl field="due" />
      </div>
    </StoryCollection>
  )
}

/** The pinned controls of a view: each is the editor of one field as a pill (R-03). */
export const PinnedControls: Story = {
  render: () => (
    <Controls
      initialState={{
        filters: [
          {field: 'status', operator: 'in', values: ['new', 'active']},
          {field: 'due', operator: 'between', values: ['@thisWeek']},
        ],
      }}
    />
  ),
}

export const PinnedControlOpen: Story = {
  render: () => <Controls initialState={{filters: [{field: 'status', operator: 'in', values: ['new', 'active']}]}} />,
  play: async ({canvasElement}) => {
    await userEvent.click(within(canvasElement).getByRole('button', {name: /^Status/}))
  },
}

/** A pinned control of a dependent field is locked until the field it depends on carries a filter. */
export const PinnedControlLocked: Story = {
  render: () => <Controls fields={dependentServiceRequestFields} />,
}

const CURRENT_USER = {id: 'p-03', label: 'Mira Solberg'}

/** A collection that knows the current user offers "Me" first for a person field; the filter stores `@me`, no id. */
export const MeInPersonEditor: Story = {
  name: '"Me" in the editor of a person field',
  render: () => <Menu currentUser={CURRENT_USER} initialState={{filters: [{field: 'owner', operator: 'in', values: ['@me']}]}} />,
  play: async ({canvasElement}) => {
    const body = await openMenu(canvasElement)
    await userEvent.click(await body.findByRole('button', {name: /^Owner/}))
  },
}

/** The pinned control and the chip name the current user in words. */
export const MeInPinnedControl: Story = {
  name: '"Me" in a pinned control',
  render: () => (
    <StoryCollection currentUser={CURRENT_USER} initialState={{filters: [{field: 'owner', operator: 'in', values: ['@me', 'p-01']}]}}>
      <div className="flex flex-wrap items-center gap-2">
        <FilterControl field="owner" />
        <FilterMenu />
      </div>
    </StoryCollection>
  ),
}

/** A reference no loaded row carries, e.g. after a reload in server mode: the collection's `referenceLabel` names it. */
export const ReferenceNamedByTheCollection: Story = {
  render: () => (
    <StoryCollection
      referenceLabel={(fieldId, id) => (fieldId === 'owner' && id === 'p-90' ? 'Jonas Reuter' : undefined)}
      initialState={{filters: [{field: 'owner', operator: 'in', values: ['p-90']}]}}
    >
      <div className="flex flex-wrap items-center gap-2">
        <FilterControl field="owner" />
        <FilterMenu />
      </div>
    </StoryCollection>
  ),
}
