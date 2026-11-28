'use client'

// The strip of areas at the top of the overview: one selectable tile per
// area with its mark, its name and what is open in it, and a button that
// adds an area.

import {Button, Stack, Text, TileGrid, toast} from '../../index'
import {AddIcon} from '../../particles/icons'
import {CONTEXT_ICONS} from '../ContextGlyph'
import {CONTEXTS, type ContextId} from '../contexts'

/** What a tile says about its area. */
export interface AreaCount {
  undertakings: number
  openTasks: number
}

export interface AreaSwitcherProps {
  value: ContextId
  onChange: (next: ContextId) => void
  counts: Record<ContextId, AreaCount>
}

export function AreaSwitcher({value, onChange, counts}: AreaSwitcherProps) {
  const options = CONTEXTS.map(context => {
    const Icon = CONTEXT_ICONS[context.value]
    return {
      id: context.value,
      glyph: <Icon aria-hidden className="size-5" />,
      label: (
        <span className="flex min-w-0 flex-col py-1.5">
          <span className="truncate">{context.label}</span>
          <Text as="span" variant="caption" tone="neutral" weight="regular" truncate>
            {counts[context.value].undertakings} Vorhaben · {counts[context.value].openTasks} offen
          </Text>
        </span>
      ),
    }
  })
  return (
    <Stack gap="sm" align="start">
      <TileGrid cols={4} value={value} options={options} onChange={onChange} className="w-full" />
      <Button variant="outline" size="sm" icon={AddIcon} onClick={() => void toast('Hier öffnet das Formular für einen neuen Bereich.')}>
        Bereich
      </Button>
    </Stack>
  )
}
