// The title of a page as a field of the surrounding form (`titleField`), and the empty text of an editable title.

import {describe, expect, it, vi} from 'vitest'
import {screen, waitFor} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {renderWithUi} from '../testing'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields, type FieldDefinition} from '../lib/fields'
import type {FormSaveResult} from '../lib/form'
import {Page} from '../templates/Page'
import {Form} from './Form'
import {PageHeader} from './PageHeader'

interface Cluster {
  name: string
  kind: string
}

const fields = defineFields<Cluster>([
  {id: 'name', label: 'Name', type: 'text', editable: true, placeholder: row => (row === undefined ? undefined : `Untitled ${row.kind}`)},
])

function ClusterPage({record, saveField, fieldsOf = fields}: {record: Cluster; saveField: (name: string, value: unknown) => FormSaveResult; fieldsOf?: FieldDefinition<Cluster>[]}) {
  const form = useRecordForm<Cluster, Cluster>({fields: fieldsOf, record, save: {mode: 'field', saveField: ({name, value}) => saveField(name, value)}})
  return (
    <Form form={form}>
      <Page title="Cluster" titleField="name">
        <p>Content</p>
      </Page>
    </Form>
  )
}

describe('PageHeader titleField', () => {
  it('reads as the heading and saves the field when edited in place', async () => {
    const saveField = vi.fn((): FormSaveResult => ({ok: true}))
    renderWithUi(<ClusterPage record={{name: 'Press line', kind: 'cluster'}} saveField={saveField} />)
    const heading = screen.getByRole('heading', {level: 1})
    await userEvent.click(screen.getByRole('button', {name: 'Press line'}))
    const input = screen.getByRole('textbox', {name: 'Name'})
    expect(heading).toContainElement(input)
    await userEvent.clear(input)
    await userEvent.type(input, 'Paint line{Enter}')
    await waitFor(() => expect(saveField).toHaveBeenCalledWith('name', 'Paint line'))
    expect(screen.getByRole('button', {name: 'Paint line'})).toHaveFocus()
  })

  it('shows the error of the field under the title and points the title at it', async () => {
    const saveField = vi.fn((): FormSaveResult => ({ok: false, fieldErrors: {name: ['Name is taken']}}))
    renderWithUi(<ClusterPage record={{name: 'Press line', kind: 'cluster'}} saveField={saveField} />)
    await userEvent.click(screen.getByRole('button', {name: 'Press line'}))
    await userEvent.type(screen.getByRole('textbox', {name: 'Name'}), ' 2{Enter}')
    const error = await screen.findByText('Name is taken')
    expect(error).toHaveAttribute('data-slot', 'title-error')
    expect(screen.getByRole('button', {name: 'Press line 2'})).toHaveAttribute('aria-describedby', error.id)
  })

  it('reads as the placeholder of the definition while empty', async () => {
    renderWithUi(<ClusterPage record={{name: '', kind: 'cluster'}} saveField={() => ({ok: true})} />)
    await userEvent.click(screen.getByRole('button', {name: 'Untitled cluster'}))
    expect(screen.getByRole('textbox', {name: 'Name'})).toHaveAttribute('placeholder', 'Untitled cluster')
  })

  it('reads as the label of the field while empty without a placeholder', () => {
    renderWithUi(<ClusterPage record={{name: '', kind: 'cluster'}} saveField={() => ({ok: true})} fieldsOf={defineFields<Cluster>([{id: 'name', label: 'Name', type: 'text', editable: true}])} />)
    expect(screen.getByRole('button', {name: 'Name'})).toBeInTheDocument()
  })

  it('shows the title as given while the field cannot be edited and is empty', () => {
    renderWithUi(<ClusterPage record={{name: '', kind: 'cluster'}} saveField={() => ({ok: true})} fieldsOf={defineFields<Cluster>([{id: 'name', label: 'Name', type: 'text'}])} />)
    expect(screen.getByRole('heading', {level: 1})).toHaveTextContent('Cluster')
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('needs a surrounding form', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => renderWithUi(<PageHeader title="Cluster" titleField="name" />)).toThrow('PageHeader with `titleField` needs a surrounding <Form>.')
    vi.mocked(console.error).mockRestore()
  })
})
