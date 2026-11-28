// The task list in the frame of the invented application. The stories differ
// in the state the collection starts with; each has its own collection id, so
// views saved in one story do not appear in another.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {exampleArgTypes, storyDensity, useStartOptions, type ExampleStart, type ExampleStoryArgs} from '../story-support'
import {Aufgabenliste, type TaskDialogTarget} from './Aufgabenliste'
import type {Task} from './fields'
import {taskDefaults, taskViews} from './views'

const meta: Meta<ExampleStoryArgs> = {
  title: '06 Beispiele/Aufgabenliste',
  parameters: {layout: 'fullscreen'},
  argTypes: exampleArgTypes,
}
export default meta

type Story = StoryObj<ExampleStoryArgs>

function Started({id, start, dialog}: {id: string; start: ExampleStart; dialog?: TaskDialogTarget}) {
  const options = useStartOptions<Task>(id, taskViews, taskDefaults, start)
  return <Aufgabenliste options={options} dialog={dialog} />
}

const startedWith =
  (id: string, start: ExampleStart = {}, dialog?: TaskDialogTarget): Story['render'] =>
  (args, {globals}) => {
    const density = storyDensity(args, globals)
    return <Started key={density ?? 'own'} id={`story-tasks-${id}`} start={{...start, density}} dialog={dialog} />
  }

// The default view "Aktuell": open tasks that are due this week or overdue, grouped by due date.
export const Default: Story = {
  render: startedWith('default'),
}

// The shipped view "Heute" with the tile of one context pressed: the tile set a filter of the toolbar (R-06).
export const Heute: Story = {
  render: startedWith('heute', {
    view: 'today',
    state: {
      filters: [
        {field: 'done', operator: 'is', values: ['false']},
        {field: 'dueBucket', operator: 'in', values: ['overdue', 'today']},
        {field: 'context', operator: 'in', values: ['office']},
      ],
    },
  }),
}

// Every task by context, finished ones last and struck through.
export const Alle: Story = {
  render: startedWith('alle', {view: 'all'}),
}

// Editing a task in the dialog (ST-04 as a dialog).
export const DialogOpen: Story = {
  render: startedWith('dialog', {}, {kind: 'edit', id: 'task-03'}),
}
