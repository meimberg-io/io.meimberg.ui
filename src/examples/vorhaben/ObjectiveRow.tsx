'use client'

// One objective as a row: title and description, its progress as a slider
// with the percentage, its weight as dots, the open tasks as a count and its
// status. Progress and weight are fields of the row's own form and save on
// their own; the status follows the progress on the server. What an
// objective looks like is the application's (R-30); the frame of the row
// (fields, focus) is the list's.

import {Badge, BadgeDot, RecordField, Text} from '../../index'
import {ListChecks} from '../../particles/icons'
import {OBJECTIVE_STATUS_OPTIONS, type Objective} from './detail-fields'

export interface ObjectiveRowProps {
  objective: Objective
}

export function ObjectiveRow({objective}: ObjectiveRowProps) {
  const status = OBJECTIVE_STATUS_OPTIONS.find(option => option.value === objective.status)
  return (
    // The row is a container: whether slider, dots and status stand beside the title follows its own width.
    <div className="@container min-w-0">
      <div className="flex min-w-0 flex-col gap-2 py-1 @xl:flex-row @xl:items-center @xl:gap-4">
        <div className="min-w-0 flex-1">
          <Text as="span" weight="medium" className="line-clamp-2 break-words">
            {objective.title}
          </Text>
          {objective.description !== '' && (
            <Text variant="caption" tone="neutral" className="line-clamp-2">
              {objective.description}
            </Text>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {/* Repeated in every row, the labels would say nothing new to the eye; they stay the names of the inputs. */}
          <RecordField name="progress" presentation="control" labelHidden className="w-full @sm:w-44" />
          <RecordField name="weight" labelHidden />
          <Badge compact variant="outline" leading={<ListChecks aria-hidden className="size-3" />} title="Offene Aufgaben">
            {objective.open}
            <span className="sr-only"> offene Aufgaben</span>
          </Badge>
          <Badge tone={status?.tone} leading={<BadgeDot />} className="@xl:w-24 @xl:justify-center">
            {status?.label}
          </Badge>
        </div>
      </div>
    </div>
  )
}
