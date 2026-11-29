'use client'

// One objective as the parts of a row: title and description, then as meta
// its progress as a slider with the percentage, its weight as dots, the open
// tasks as a count and its status. Progress and weight are fields of the
// row's own form and save on their own; the status follows the progress on
// the server. What an objective shows is the application's (R-30); how the
// parts stand, by the width of the row, is the list's.

import {Badge, BadgeDot, RecordField, type RowParts} from '../../index'
import {ListChecks} from '../../particles/icons'
import {OBJECTIVE_STATUS_OPTIONS, type Objective} from './detail-fields'

export function objectiveRow(objective: Objective): RowParts {
  const status = OBJECTIVE_STATUS_OPTIONS.find(option => option.value === objective.status)
  return {
    title: objective.title,
    description: objective.description === '' ? undefined : objective.description,
    meta: (
      <>
        {/* Repeated in every row, the labels would say nothing new to the eye; they stay the names of the inputs. */}
        <RecordField name="progress" presentation="control" labelHidden className="w-44" />
        <RecordField name="weight" labelHidden />
        <Badge compact variant="outline" leading={<ListChecks aria-hidden />} title="Offene Aufgaben">
          {objective.open}
          <span className="sr-only"> offene Aufgaben</span>
        </Badge>
        <Badge tone={status?.tone} leading={<BadgeDot />} className="w-24 justify-center">
          {status?.label}
        </Badge>
      </>
    ),
  }
}
