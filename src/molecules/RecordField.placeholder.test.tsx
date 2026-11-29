// The empty text a field definition brings (`placeholder`), and the one of a place that wins over it.

import {describe, expect, it} from 'vitest'
import {screen} from '@testing-library/react'
import {renderWithUi} from '../testing'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields} from '../lib/fields'
import type {FieldEntry} from '../lib/form'
import type {RecordSaveMode} from '../lib/record-components'
import {FieldInput} from './FieldInput'
import {Form} from '../organisms/Form'
import {RecordFieldScope} from './RecordField'
import {RecordFields} from '../organisms/RecordFields'

interface Machine {
  label: string
  maker: string
}

const fields = defineFields<Machine>([{id: 'label', label: 'Label', type: 'text', editable: true, placeholder: row => row?.maker}])

function MachineForm({entries, mode}: {entries: FieldEntry[]; mode: RecordSaveMode}) {
  const form = useRecordForm<Machine, Machine>({
    fields,
    record: {label: '', maker: 'Musterwerk press'},
    save: mode === 'field' ? {mode: 'field', saveField: () => ({ok: true})} : {mode: 'explicit', submit: () => ({ok: true})},
  })
  return (
    <Form form={form}>
      <RecordFieldScope edits="placed">
        <RecordFields fields={entries} />
      </RecordFieldScope>
    </Form>
  )
}

describe('placeholder of a definition', () => {
  it('is the placeholder of the open input, for the record', () => {
    renderWithUi(<MachineForm entries={['label']} mode="explicit" />)
    expect(screen.getByRole('textbox', {name: 'Label'})).toHaveAttribute('placeholder', 'Musterwerk press')
  })

  it('is what an empty quiet value reads as', () => {
    renderWithUi(<MachineForm entries={['label']} mode="field" />)
    expect(screen.getByRole('button', {name: /Musterwerk press/})).toBeInTheDocument()
  })

  it('gives way to the placeholder of the place', () => {
    renderWithUi(<MachineForm entries={[{field: 'label', placeholder: 'Name the machine'}]} mode="explicit" />)
    expect(screen.getByRole('textbox', {name: 'Label'})).toHaveAttribute('placeholder', 'Name the machine')
  })

  it('is the placeholder of an input used on its own', () => {
    const [field] = defineFields<Machine>([{id: 'label', label: 'Label', type: 'text', placeholder: 'Untitled'}])
    renderWithUi(<FieldInput field={field!} value="" onChange={() => {}} aria-label="Label" />)
    expect(screen.getByRole('textbox', {name: 'Label'})).toHaveAttribute('placeholder', 'Untitled')
  })
})
