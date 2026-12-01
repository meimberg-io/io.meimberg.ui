// `FieldOption.tint` on a plain choice: a dot in the tint wherever the option shows, which wins over `tone`.

import {describe, expect, it} from 'vitest'
import {render, screen, within} from '@testing-library/react'
import {renderWithUi} from '../testing'
import {FilterChips} from '../molecules/FilterChips'
import {FilterMenu} from '../molecules/FilterMenu'
import {FieldInput} from '../molecules/FieldInput'
import {defineFields} from '../lib/fields'
import {FieldValueContent} from './data-table/cells'
import {GroupMarkView, groupMarkOf} from './collection/group-mark'
import {renderZone} from './collection/test-harness'
import {chipServiceRequestFields} from '../organisms/collection-story-data'

interface Job {
  id: string
  kind: string
  tags: string[]
}

const FORMAT = {locale: 'en', timeZone: 'UTC', labels: {yes: 'Yes', no: 'No'}}
const [kindField, mixedField] = defineFields<Job>([
  {
    id: 'kind',
    label: 'Kind',
    type: 'select',
    options: [
      {value: 'call', label: 'Call', tint: 'sky'},
      {value: 'visit', label: 'Visit', tone: 'warning'},
      {value: 'both', label: 'Both', tone: 'warning', tint: 'olive'},
    ],
  },
  {
    id: 'tags',
    label: 'Kinds',
    type: 'multiSelect',
    input: 'list',
    options: [
      {value: 'a', label: 'Alpha', tint: 'plum'},
      {value: 'b', label: 'Beta', tone: 'success'},
    ],
  },
])

describe('the tint of a plain choice option', () => {
  it('leads the badge of a cell with a dot in the tint, and a tint beats a tone', () => {
    const {container, rerender} = render(<FieldValueContent field={kindField!} row={{id: '1', kind: 'call', tags: []}} value="call" format={FORMAT} tabbable={false} />)
    expect(container.querySelector('.bg-context-sky')).not.toBeNull()
    rerender(<FieldValueContent field={kindField!} row={{id: '1', kind: 'both', tags: []}} value="both" format={FORMAT} tabbable={false} />)
    expect(container.querySelector('.bg-context-olive')).not.toBeNull()
    expect(container.querySelector('[class*="warning"]')).toBeNull()
    rerender(<FieldValueContent field={kindField!} row={{id: '1', kind: 'visit', tags: []}} value="visit" format={FORMAT} tabbable={false} />)
    expect(container.querySelector('[class*="bg-context-"]')).toBeNull()
  })

  it('leads each badge of a multi-select cell', () => {
    const {container} = render(<FieldValueContent field={mixedField!} row={{id: '1', kind: 'call', tags: ['a', 'b']}} value={['a', 'b']} format={FORMAT} tabbable={false} />)
    expect(container.querySelectorAll('.bg-context-plum')).toHaveLength(1)
  })

  it('leads the group head of a grouping by the field', () => {
    const rows: Job[] = [{id: '1', kind: 'call', tags: []}]
    const mark = groupMarkOf(kindField!, 'call', rows)
    expect(mark).toMatchObject({tint: 'sky'})
    const {container} = render(<GroupMarkView mark={mark} />)
    expect(container.querySelector('.bg-context-sky')).not.toBeNull()
  })

  it('leads the value of the choice trigger and its options', () => {
    const {container} = renderWithUi(<FieldInput field={kindField!} value="call" aria-label="Kind" onChange={() => undefined} />)
    expect(container.querySelector('.bg-context-sky')).not.toBeNull()
  })

  it('leads the filter chips of the field', () => {
    const fields = chipServiceRequestFields.map(field =>
      field.id === 'status' && field.type === 'select' ? {...field, options: field.options.map(option => ({...option, tone: undefined, tint: 'teal' as const}))} : field,
    )
    renderZone(<FilterChips field="status" />, {fields})
    const chip = screen.getByRole('button', {name: /^New/})
    expect(chip.querySelector('.bg-context-teal')).not.toBeNull()
  })

  it('leads the values of the filter menu', async () => {
    const fields = chipServiceRequestFields.map(field =>
      field.id === 'status' && field.type === 'select' ? {...field, options: field.options.map(option => ({...option, tone: undefined, tint: 'plum' as const}))} : field,
    )
    const {user} = renderZone(<FilterMenu />, {fields})
    await user.click(screen.getByRole('button', {name: /^Filter/}))
    const dialog = await screen.findByRole('dialog', {name: 'Filter'})
    await user.click(within(dialog).getByRole('button', {name: /^Status/}))
    expect(dialog.querySelector('.bg-context-plum')).not.toBeNull()
  })
})
