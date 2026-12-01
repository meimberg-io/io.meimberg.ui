// The task list in the frame of the invented application. The stories differ
// in the state the collection starts with; each has its own collection id, so
// views saved in one story do not appear in another.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {expect, fireEvent, userEvent, within} from 'storybook/test'
import {exampleArgTypes, startOptions, storyDensity, type ExampleStart, type ExampleStoryArgs} from '../story-support'
import {Aufgabenliste, type TaskDialogTarget} from './Aufgabenliste'
import {tasks} from './data'
import type {Task} from './fields'
import {taskDefaults} from './views'

const meta: Meta<ExampleStoryArgs> = {
  title: '08 Beispiele/Aufgabenliste',
  parameters: {layout: 'fullscreen'},
  argTypes: exampleArgTypes,
}
export default meta

type Story = StoryObj<ExampleStoryArgs>

const startedWith =
  (id: string, start: ExampleStart = {}, dialog?: TaskDialogTarget): Story['render'] =>
  (args, {globals}) => {
    const density = storyDensity(args, globals)
    return <Aufgabenliste key={density ?? 'own'} options={startOptions<Task>(`story-tasks-${id}`, taskDefaults, {...start, density})} dialog={dialog} />
  }

// The default view "Aktuell": open tasks that are due this week or overdue, grouped by how far their date is away.
export const Default: Story = {
  render: startedWith('default'),
}

// The shipped view "Heute" with the tile of one area pressed: the tile set a filter of the toolbar (R-06).
export const Heute: Story = {
  render: startedWith('heute', {
    view: 'today',
    state: {
      filters: [
        {field: 'done', operator: 'is', values: ['false']},
        {field: 'due', operator: 'lte', values: ['@today']},
        {field: 'context', operator: 'in', values: ['office']},
      ],
    },
  }),
}

// Every open task.
export const Alle: Story = {
  render: startedWith('alle', {view: 'all'}),
}

// Editing a task in the dialog (ST-04 as a dialog): title, two formatted texts, area and goal, the property row
// of chips, and "In Bucket verschieben" beside cancel and save.
export const DialogOpen: Story = {
  render: startedWith('dialog', {}, {kind: 'edit', id: 'task-33'}),
}

const edited = tasks.find(task => task.id === 'task-33')!
const sibling = tasks.find(task => task.list === edited.list && task.id !== edited.id)!

// A save that failed: the server refuses a title another task of the list carries already. The message stands at
// the field and in the overview at the top of the dialog, and the move waits for the changes.
export const DialogWithErrors: Story = {
  render: startedWith('dialog-errors', {}, {kind: 'edit', id: 'task-33'}),
  play: async () => {
    const dialog = within(await within(document.body).findByRole('dialog', {name: edited.title}))
    // `userEvent.type` loses its text when the browser window has no system focus: Chrome then fires no focus event,
    // user-event never wraps the field's value setter, and React's value tracker swallows the input event. The value
    // comes as an input event instead.
    fireEvent.input(dialog.getByRole('textbox', {name: 'Titel'}), {target: {value: sibling.title}})
    await userEvent.click(dialog.getByRole('button', {name: 'Speichern'}))
    const message = 'In diesem Bucket gibt es schon eine Aufgabe mit diesem Titel.'
    await expect(await dialog.findByText(message)).toBeInTheDocument()
    await expect(dialog.getByRole('button', {name: `Titel: ${message}`})).toBeInTheDocument()
  },
}
