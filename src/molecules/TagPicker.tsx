'use client'

// TagPicker — the one way to choose tags, in a form and in a filter: a search
// field, then the tags of each group under its head (the vocabularies of the
// tags, `groups`), side by side as tags in their tints, a tag with a `color`
// from its data with a dot in it, a chosen one marked by a check. A click chooses or drops a tag. While the search finds no tag of that
// name, a row at the foot adds one: the groups a new tag may join (`createIn`)
// as tags to pick from, then the button that adds the typed name. Enter takes
// the first tag found, else adds the name.

import {useMemo, useState, type KeyboardEvent} from 'react'
import {TextField} from '../atoms/TextField'
import {groupItems} from '../atoms/internal/itemList'
import {ListGroup} from '../internal/ListGroup'
import {OptionMark} from '../internal/collection/option-mark'
import {useLabels} from '../i18n/context'
import {cn} from '../lib/cn'
import type {FieldOption, FieldReferenceGroup} from '../lib/fields'
import {CONTEXT_TINT_ROLE} from '../lib/visual-language'
import {AddIcon, Check} from '../particles/icons'

export interface TagPickerLabels {
  search: string
  searchAndCreate: string
  /** The button that adds the typed name; `{label}` is the name. */
  create: string
  /** Accessible name of the choice of the group a new tag joins. */
  createIn: string
  noTags: string
}

const defaultLabels: TagPickerLabels = {
  search: 'Search…',
  searchAndCreate: 'Search or add…',
  create: 'Add “{label}”',
  createIn: 'Group of the new tag',
  noTags: 'No tags',
}

export interface TagPickerProps {
  /** Every tag that can be chosen, each with its tint and its `group`. */
  options: readonly FieldOption[]
  /** The groups of the tags, in this order, each under its head; tags of no listed group stand first. */
  groups?: readonly FieldReferenceGroup[]
  /** The values of the chosen tags. */
  value: readonly string[]
  /** Chooses or drops the tag of `value`. */
  onToggle: (value: string) => void
  /** Adds a tag of the typed name to `group` and chooses it. Without it no tag can be added. */
  onCreate?: (label: string, group: string | undefined) => Promise<FieldOption | null | undefined> | FieldOption | null | undefined
  /** The groups a new tag may join, the first by default. Default: every group of `groups`. */
  createIn?: readonly string[]
  /** No value beyond the chosen ones can be chosen. */
  full?: boolean
  className?: string
  labels?: Partial<TagPickerLabels>
}

const TAG_BUTTON =
  'inline-flex h-5 max-w-full shrink-0 cursor-pointer items-center gap-1 rounded-full px-2 caption leading-none font-medium whitespace-nowrap state-soft transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 aria-pressed:ring-1 aria-pressed:ring-current [&_svg]:size-[11px]'

export function TagPicker({options, groups, value, onToggle, onCreate, createIn, full = false, className, labels}: TagPickerProps) {
  const l = useLabels('tagPicker', defaultLabels, labels)
  const [query, setQuery] = useState('')
  const creatable = createIn ?? groups?.map(group => group.id) ?? []
  const [createGroup, setCreateGroup] = useState<string | undefined>(creatable[0])
  const [creating, setCreating] = useState(false)
  const chosen = useMemo(() => new Set(value), [value])

  const needle = query.trim().toLowerCase()
  const found = useMemo(
    () =>
      [...options]
        .filter(option => needle === '' || option.label.toLowerCase().includes(needle))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [options, needle],
  )
  const {runs, items} = groupItems(found, groups)
  const exact = options.some(option => option.label.toLowerCase() === needle && (createGroup === undefined || option.group === createGroup))
  const canCreate = onCreate !== undefined && needle !== '' && !exact && !creating

  const create = async () => {
    if (!canCreate) return
    setCreating(true)
    try {
      const option = await onCreate(query.trim(), createGroup)
      if (option !== null && option !== undefined) {
        if (!chosen.has(option.value)) onToggle(option.value)
        setQuery('')
      }
    } finally {
      setCreating(false)
    }
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return
    event.preventDefault()
    const first = items[0]
    if (first !== undefined && (!full || chosen.has(first.value))) onToggle(first.value)
    else void create()
  }

  const tag = (option: FieldOption) => {
    const on = chosen.has(option.value)
    return (
      <button
        key={option.value}
        type="button"
        aria-pressed={on}
        disabled={full && !on}
        data-slot="tag-choice"
        className={cn(TAG_BUTTON, option.tint === undefined ? 'tint-neutral' : CONTEXT_TINT_ROLE[option.tint])}
        onClick={() => onToggle(option.value)}
      >
        {on && <Check aria-hidden strokeWidth={3} />}
        {option.color !== undefined && <OptionMark color={option.color} />}
        <span className="truncate">{option.label}</span>
      </button>
    )
  }

  return (
    <div data-slot="tag-picker" className={cn('flex flex-col gap-2', className)}>
      <TextField
        className="h-8"
        autoFocus
        aria-label={onCreate ? l.searchAndCreate : l.search}
        placeholder={onCreate ? l.searchAndCreate : l.search}
        value={query}
        onChange={event => setQuery(event.target.value)}
        onKeyDown={onKeyDown}
      />
      {/* The padding leaves room for the ring of a chosen tag, which the scrolling would cut off. */}
      <div className="-m-1 flex max-h-72 flex-col overflow-y-auto p-1">
        {runs.map(run =>
          run.group === null ? (
            <div key="" className="flex flex-wrap gap-1.5 pb-1">
              {run.items.map(({item}) => tag(item))}
            </div>
          ) : (
            <ListGroup key={run.group.id} group={run.group}>
              <div className="flex flex-wrap gap-1.5 pb-1">{run.items.map(({item}) => tag(item))}</div>
            </ListGroup>
          ),
        )}
        {runs.length === 0 && !canCreate && <p className="py-1 caption text-muted-foreground">{l.noTags}</p>}
      </div>
      {canCreate && (
        <div data-slot="tag-create" className="flex items-center justify-between gap-2 border-t border-border pt-2">
          {creatable.length > 1 && groups !== undefined ? (
            <div role="radiogroup" aria-label={l.createIn} className="flex flex-wrap items-center gap-1">
              {creatable.map(id => {
                const group = groups.find(candidate => candidate.id === id)
                const tint = options.find(option => option.group === id)?.tint
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={id === createGroup}
                    className={cn(TAG_BUTTON, 'aria-checked:ring-1 aria-checked:ring-current', tint === undefined ? 'tint-neutral' : CONTEXT_TINT_ROLE[tint])}
                    onClick={() => setCreateGroup(id)}
                  >
                    {group?.label ?? id}
                  </button>
                )
              })}
            </div>
          ) : (
            <span />
          )}
          <button
            type="button"
            disabled={creating}
            onClick={() => void create()}
            className="inline-flex min-w-0 cursor-pointer items-center gap-1 rounded-control px-2 py-1 body text-foreground state-hover disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-3.5"
          >
            <AddIcon aria-hidden className="shrink-0" />
            <span className="truncate">{l.create.replace('{label}', query.trim())}</span>
          </button>
        </div>
      )}
    </div>
  )
}
