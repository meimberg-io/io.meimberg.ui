// The filter menu of the toolbar and the pinned filter control. All stories
// share the invented service requests of collection-story-data.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {userEvent, within} from 'storybook/test'
import {dependentServiceRequestFields, StoryCollection, type StoryCollectionOptions} from './collection-story-data'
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
