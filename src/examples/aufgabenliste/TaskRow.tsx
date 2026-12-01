'use client'

// One task as the parts of a row: the title with markers for a note and for
// waiting, one line of description as plain text, then the list as meta. What
// a task means beyond that its fields say (`role`): the list leads the row with
// the circle in the colour of the priority, which ticks the task off, puts the
// due date before the meta and the tile of the area at the end, and fades a
// finished task. How the parts stand, by the width of the row, and the frame
// around it (menu, context menu, focus, grouping) are the list's.

import {Badge, formatFieldText, useUiLocale, type RowParts} from '../../index'
import {Hourglass, StickyNote} from '../../particles/icons'
import {LISTS, taskFields, type Task} from './fields'

const DESCRIPTION_FIELD = taskFields.find(field => field.id === 'description')!

function Description({task}: {task: Task}) {
  const locale = useUiLocale()
  return <>{formatFieldText(DESCRIPTION_FIELD, task.description, {locale})}</>
}

export function taskRow(task: Task): RowParts {
  const list = LISTS.find(entry => entry.value === task.list)
  return {
    title: (
      <>
        {task.title}
        {task.note !== '' && <StickyNote role="img" aria-label="Mit Notiz" className="ml-1.5 inline size-3.5 align-[-2px] text-muted-foreground" />}
        {task.waiting && (
          <Badge iconOnly leading={<Hourglass className="size-3" />} className="ml-1.5 align-middle">
            Wartet
          </Badge>
        )}
      </>
    ),
    description: task.description === '' ? undefined : <Description task={task} />,
    // A fixed width in a wide row, so the lists of all rows stand in a column.
    meta: [list !== undefined && {kind: 'text', text: list.label, icon: list.icon, width: 'md', align: 'end'}],
  }
}
