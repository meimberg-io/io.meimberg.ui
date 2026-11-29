'use client'

// One linked list as a row: the mark of the tool it comes from, its name and
// source, its open tasks by priority and when it was last synchronised. What
// a linked list looks like is the application's (R-30); the frame of the row
// (actions, focus) is the list's.

import {Badge, Text, formatRelativeTime, useUiLocale} from '../../index'
import {ClipboardList, Inbox, ListTodo, SquareKanban, Ticket} from '../../particles/icons'
import {DETAIL_NOW} from './detail-data'
import {SOURCE_OPTIONS, type Bucket, type BucketSource} from './detail-fields'
import {TaskDots} from './UndertakingTile'

const SOURCE_ICONS: Record<BucketSource, typeof ClipboardList> = {tasks: ListTodo, tickets: Ticket, mail: Inbox, board: SquareKanban}

export interface BucketRowProps {
  bucket: Bucket
}

export function BucketRow({bucket}: BucketRowProps) {
  const locale = useUiLocale()
  const source = SOURCE_OPTIONS.find(option => option.value === bucket.source)
  const Icon = SOURCE_ICONS[bucket.source]
  const synced = formatRelativeTime(bucket.syncedAt, {locale, now: DETAIL_NOW})
  return (
    <div className="flex min-w-0 items-center gap-3 py-1">
      <Badge shape="rounded" iconOnly leading={<Icon className="size-4" />} className="size-8 shrink-0 justify-center p-0">
        {source?.label}
      </Badge>
      <div className="min-w-0 flex-1">
        <Text as="span" weight="medium" truncate className="block">
          {bucket.name}
        </Text>
        <Text as="span" variant="caption" tone="neutral" truncate className="block">
          {source?.label} · <time dateTime={bucket.syncedAt}>{synced}</time>
        </Text>
      </div>
      <TaskDots tasks={bucket.tasks} />
    </div>
  )
}
