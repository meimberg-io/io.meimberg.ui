// Gaps the migration of an app named: options with icons and search, loaded options, segments, secrets, colours,
// files held until saving, chips with the app's editor and display, places that are locked, hidden or carry an
// element, the labels of places in hints, and the empty text of formatted text.

import {useState, type ReactNode} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {fireEvent, render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useWatch, type Control} from 'react-hook-form'
import {z} from 'zod'
import {renderWithUi} from '../testing'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields, type FieldDefinition, type FieldOption} from '../lib/fields'
import type {FieldEntry, FormSaveResult} from '../lib/form'
import type {RecordSave} from '../lib/record-components'
import {Star} from '../particles/icons'
import {FieldInput} from './FieldInput'
import {Form} from '../organisms/Form'
import {RecordFieldScope} from './RecordField'
import {RecordFields} from '../organisms/RecordFields'

type Values = Record<string, unknown>

function Probe({control}: {control: Control}) {
  const values = useWatch({control})
  return <output data-testid="values">{JSON.stringify(values)}</output>
}

function values(): Values {
  return JSON.parse(screen.getByTestId('values').textContent ?? '{}') as Values
}

interface HarnessProps {
  fields: FieldDefinition<Values>[]
  entries?: FieldEntry[]
  record?: Values
  save?: RecordSave<Values, Values>
  schema?: z.ZodType<Values>
  children?: ReactNode
}

function Harness({fields, entries, record, save = {mode: 'explicit', submit: () => ({ok: true})}, schema, children}: HarnessProps) {
  const form = useRecordForm<Values, Values>({fields, record, save, schema: schema as never})
  return (
    <Form form={form}>
      <RecordFieldScope edits="placed">
        {entries !== undefined && <RecordFields fields={entries} />}
        {children}
      </RecordFieldScope>
      <Probe control={form.methods.control as unknown as Control} />
      <button type="button" onClick={() => void form.submit()}>
        Submit
      </button>
    </Form>
  )
}

const KINDS: FieldOption[] = [
  {value: 'idea', label: 'Idea', icon: Star, description: 'Something to try'},
  {value: 'note', label: 'Note', description: 'Something to keep'},
]

describe('options with icon and description', () => {
  it('lead with the icon and show the description in the list', async () => {
    renderWithUi(<Harness fields={defineFields<Values>([{id: 'kind', label: 'Kind', type: 'select', options: KINDS}])} record={{kind: 'idea'}} entries={['kind']} />)
    const trigger = screen.getByRole('combobox', {name: 'Kind'})
    expect(trigger.querySelector('[data-slot="option-icon"]')).not.toBeNull()
    await userEvent.click(trigger)
    expect(await screen.findByText('Something to keep')).toBeInTheDocument()
  })

  it('stand in a searchable list beyond seven options', async () => {
    const many = Array.from({length: 9}, (_, index) => ({value: `w${index}`, label: `Workshop ${index + 1}`}))
    renderWithUi(<Harness fields={defineFields<Values>([{id: 'site', label: 'Site', type: 'select', options: many}])} entries={['site']} />)
    await userEvent.click(screen.getByRole('combobox', {name: 'Site'}))
    const search = await screen.findByPlaceholderText('Search…')
    await userEvent.type(search, 'p 9')
    expect(screen.getAllByRole('option').map(option => option.textContent)).toEqual(['Workshop 9'])
    await userEvent.click(screen.getByRole('option', {name: 'Workshop 9'}))
    expect(values().site).toBe('w8')
  })
})

describe('options loaded for the value of another field', () => {
  const ACCOUNTS: FieldOption[] = [
    {value: 'north', label: 'North'},
    {value: 'south', label: 'South'},
  ]

  it('loads per value, keeps the id as the value and reads it by its label', async () => {
    const loadOptionsFor = vi.fn(async (context: Record<string, unknown>) =>
      context.account === 'north' ? [{value: 'q1', label: 'Queue north'}] : [{value: 'q2', label: 'Queue south'}],
    )
    const fields = defineFields<Values>([
      {id: 'account', label: 'Account', type: 'select', options: ACCOUNTS},
      {id: 'queue', label: 'Queue', type: 'select', dependsOn: 'account', options: [], loadOptionsFor},
    ])
    renderWithUi(<Harness fields={fields} record={{account: 'north', queue: null}} entries={['account', 'queue']} />)
    await userEvent.click(screen.getByRole('combobox', {name: 'Queue'}))
    await userEvent.click(await screen.findByRole('option', {name: 'Queue north'}))
    expect(values().queue).toBe('q1')
    expect(screen.getByRole('combobox', {name: 'Queue'})).toHaveTextContent('Queue north')
    expect(loadOptionsFor).toHaveBeenCalledWith({account: 'north'}, expect.objectContaining({signal: expect.any(AbortSignal)}))
  })

  it('shows an error with retry and loads again', async () => {
    let fail = true
    const loadOptionsFor = vi.fn(async () => {
      if (fail) throw new Error('down')
      return [{value: 'q1', label: 'Queue north'}]
    })
    const fields = defineFields<Values>([
      {id: 'account', label: 'Account', type: 'select', options: ACCOUNTS},
      {id: 'queue', label: 'Queue', type: 'select', dependsOn: 'account', options: [], loadOptionsFor},
    ])
    renderWithUi(<Harness fields={fields} record={{account: 'north', queue: null}} entries={['queue']} />)
    await userEvent.click(screen.getByRole('combobox', {name: 'Queue'}))
    expect(await screen.findByText('Could not load the list')).toBeInTheDocument()
    fail = false
    await userEvent.click(screen.getByRole('button', {name: 'Retry'}))
    expect(await screen.findByRole('option', {name: 'Queue north'})).toBeInTheDocument()
  })
})

describe('select as segments', () => {
  it('shows no chosen segment without a value and chooses on click', async () => {
    const fields = defineFields<Values>([{id: 'scope', label: 'Scope', type: 'select', input: 'segmented', options: KINDS}])
    renderWithUi(<Harness fields={fields} entries={['scope']} />)
    const group = screen.getByRole('radiogroup', {name: 'Scope'})
    expect(within(group).getAllByRole('radio').every(radio => radio.getAttribute('aria-checked') === 'false')).toBe(true)
    expect(group.querySelector('[data-slot="thumb"]')).toHaveAttribute('hidden')
    await userEvent.click(within(group).getByRole('radio', {name: 'Note'}))
    expect(values().scope).toBe('note')
  })
})

describe('secret text', () => {
  it('masks the input, offers no stored password and shows it on demand', async () => {
    const fields = defineFields<Values>([{id: 'token', label: 'Token', type: 'text', secret: true}])
    renderWithUi(<Harness fields={fields} entries={['token']} />)
    const input = screen.getByLabelText('Token')
    expect(input).toHaveAttribute('type', 'password')
    expect(input).toHaveAttribute('autocomplete', 'new-password')
    await userEvent.click(screen.getByRole('button', {name: 'Show'}))
    expect(input).toHaveAttribute('type', 'text')
    expect(screen.getByRole('button', {name: 'Hide'})).toHaveAttribute('aria-pressed', 'true')
  })

  it('reads as dots where it only reads', () => {
    const fields = defineFields<Values>([{id: 'token', label: 'Token', type: 'text', secret: true}])
    renderWithUi(<Harness fields={fields} record={{token: 'abc123'}} entries={[{field: 'token', readOnly: true}]} />)
    expect(screen.queryByText('abc123')).toBeNull()
    expect(screen.getByText('••••••••')).toBeInTheDocument()
  })
})

describe('colour', () => {
  const fields = defineFields<Values>([{id: 'tint', label: 'Tint', type: 'color', fallback: '#336699'}])

  it('takes a typed hex code and leaves text that is no colour out of the value', async () => {
    renderWithUi(<Harness fields={fields} entries={['tint']} />)
    const input = screen.getByLabelText('Tint')
    expect(input).toHaveAttribute('placeholder', '#336699'.toUpperCase())
    await userEvent.type(input, '#12')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(values().tint).toBeNull()
    await userEvent.type(input, '3')
    expect(values().tint).toBe('#112233')
  })

  it('returns a set colour to its fallback', async () => {
    renderWithUi(<Harness fields={fields} record={{tint: '#aa0000'}} entries={['tint']} />)
    await userEvent.click(screen.getByRole('button', {name: 'Use default'}))
    expect(values().tint).toBeNull()
  })
})

describe('rating with its value', () => {
  it('shows the value beside the dots', () => {
    const fields = defineFields<Values>([{id: 'weight', label: 'Weight', type: 'number', input: 'rating', showValue: true}])
    renderWithUi(<Harness fields={fields} record={{weight: 3}} entries={['weight']} />)
    expect(document.querySelector('[data-slot="rating-value"]')).toHaveTextContent('3 / 5')
  })
})

describe('text area that grows', () => {
  it('starts at min rows and marks itself as growing', () => {
    const fields = defineFields<Values>([{id: 'note', label: 'Note', type: 'text', multiline: {min: 2, max: 6}}])
    renderWithUi(<Harness fields={fields} entries={['note']} />)
    const area = screen.getByLabelText('Note')
    expect(area).toHaveAttribute('rows', '2')
    expect(area).toHaveAttribute('data-grows')
  })
})

describe('files held until saving', () => {
  it('puts the chosen file into the value instead of uploading it', async () => {
    const submit = vi.fn<(values: Values) => FormSaveResult>(() => ({ok: true}))
    const fields = defineFields<Values>([{id: 'avatar', label: 'Picture', type: 'files', deferred: true, multiple: false, preview: 'avatar', accept: 'image/*'}])
    renderWithUi(<Harness fields={fields} entries={['avatar']} save={{mode: 'explicit', submit}} />)
    const file = new File(['x'], 'me.png', {type: 'image/png'})
    const input = document.querySelector('[data-slot="file-input"]') as HTMLInputElement
    await userEvent.upload(input, file)
    expect(screen.getByRole('button', {name: 'Change'})).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', {name: 'Submit'}))
    await waitFor(() => expect(submit).toHaveBeenCalled())
    expect((submit.mock.calls[0][0].avatar as File[])[0]).toBe(file)
  })
})

describe('chips with the app editor and display', () => {
  const fields = defineFields<Values>([{id: 'kind', label: 'Kind', type: 'select', options: KINDS, editable: true}])

  it('gives an app editor the form of the row: the chip is the library’s, the editor fills its popover', async () => {
    const appearances: string[] = []
    const fieldsWithDue = defineFields<Values>([
      {id: 'kind', label: 'Kind', type: 'select', options: KINDS, editable: true},
      {id: 'size', label: 'Size', type: 'select', options: KINDS, editable: true},
    ])
    renderWithUi(
      <Harness fields={fieldsWithDue} record={{kind: 'idea', size: 'idea'}}>
        <RecordFields
          layout="chips"
          fields={[
            {
              field: 'kind',
              display: ({value}) => <span>Own {String(value)}</span>,
              editor: ({onChange, onCommit, appearance}) => {
                appearances.push(appearance)
                return (
                  <button
                    type="button"
                    onClick={() => {
                      onChange('note')
                      onCommit()
                    }}
                  >
                    Own picker
                  </button>
                )
              },
            },
            'size',
          ]}
        />
      </Harness>,
    )
    const chip = screen.getByRole('button', {name: /^Kind/})
    const sibling = screen.getByRole('button', {name: /^Size/})
    // One family: the app's chip carries exactly the classes of the library's chip beside it.
    expect(chip).toHaveAttribute('data-slot', 'field-chip')
    expect(chip.className).toBe(sibling.className)
    expect(chip).toHaveTextContent('Own idea')
    expect(screen.queryByRole('button', {name: 'Own picker'})).toBeNull()
    await userEvent.click(chip)
    await userEvent.click(within(await screen.findByRole('dialog', {name: 'Kind'})).getByRole('button', {name: 'Own picker'}))
    expect(values().kind).toBe('note')
    expect(appearances).toContain('chip')
    await waitFor(() => expect(screen.queryByRole('dialog', {name: 'Kind'})).not.toBeInTheDocument())
  })

  it('tells an editor in the field form that it stands as a field', () => {
    let appearance: string | undefined
    renderWithUi(
      <Harness fields={fields} record={{kind: 'idea'}}>
        <RecordFields
          fields={[
            {
              field: 'kind',
              editor: context => {
                appearance = context.appearance
                return <span>Own input</span>
              },
            },
          ]}
        />
      </Harness>,
    )
    expect(screen.getByText('Own input')).toBeInTheDocument()
    expect(appearance).toBe('field')
  })

  it('reads the display in the chip and opens the options', async () => {
    renderWithUi(
      <Harness fields={fields} record={{kind: 'idea'}}>
        <RecordFields layout="chips" fields={[{field: 'kind', display: ({value}) => <span>Shown {String(value)}</span>}]} />
      </Harness>,
    )
    const chip = screen.getByRole('button', {name: /Kind/})
    expect(chip).toHaveTextContent('Shown idea')
    await userEvent.click(chip)
    await userEvent.click(within(await screen.findByRole('menu', {name: 'Kind'})).getByRole('menuitemradio', {name: 'Note'}))
    expect(values().kind).toBe('note')
  })
})

describe('places', () => {
  it('locks a field with a reason that describes it', () => {
    const fields = defineFields<Values>([{id: 'title', label: 'Title', type: 'text'}])
    renderWithUi(<Harness fields={fields} entries={[{field: 'title', disabled: 'Not supported by this provider'}]} />)
    const input = screen.getByLabelText('Title')
    expect(input).toBeDisabled()
    const note = screen.getByText('Not supported by this provider')
    expect(input).toHaveAttribute('aria-describedby', note.id)
  })

  it('hides a field whose visibleWhen fails, and the schema neither sees nor sends it', async () => {
    const submit = vi.fn<(values: Values) => FormSaveResult>(() => ({ok: true}))
    const fields = defineFields<Values>([
      {id: 'provider', label: 'Provider', type: 'select', options: [{value: 'mail', label: 'Mail'}, {value: 'chat', label: 'Chat'}]},
      {id: 'mailbox', label: 'Mailbox', type: 'text', visibleWhen: current => current.provider === 'mail'},
    ])
    const schema = z.object({provider: z.string(), mailbox: z.string().min(1, 'Enter a mailbox').optional()})
    renderWithUi(<Harness fields={fields} record={{provider: 'chat', mailbox: ''}} entries={['provider', 'mailbox']} save={{mode: 'explicit', submit}} schema={schema as never} />)
    expect(screen.queryByLabelText('Mailbox')).toBeNull()
    await userEvent.click(screen.getByRole('button', {name: 'Submit'}))
    await waitFor(() => expect(submit).toHaveBeenCalled())
    expect(submit.mock.calls[0][0]).toEqual({provider: 'chat'})
  })

  it('puts an element at the end of the input', () => {
    const fields = defineFields<Values>([{id: 'mailbox', label: 'Mailbox', type: 'text'}])
    renderWithUi(<Harness fields={fields} entries={[{field: 'mailbox', trailing: <span title="Checked">ok</span>}]} />)
    const trailing = document.querySelector('[data-slot="field-trailing"]') as HTMLElement
    expect(trailing).toHaveTextContent('ok')
    expect(trailing.parentElement).toContainElement(screen.getByLabelText('Mailbox'))
  })

  it('names the field it depends on by the label of its place', () => {
    const fields = defineFields<Values>([
      {id: 'project', label: 'Project', type: 'select', options: KINDS},
      {id: 'state', label: 'State', type: 'select', dependsOn: 'project', options: KINDS},
    ])
    renderWithUi(<Harness fields={fields} entries={[{field: 'project', label: 'Source'}, 'state']} />)
    expect(screen.getByText('Choose Source first')).toBeInTheDocument()
  })
})

describe('RecordFields with a title', () => {
  it('stands in a section named by its heading', () => {
    const fields = defineFields<Values>([{id: 'title', label: 'Title', type: 'text'}])
    renderWithUi(
      <Harness fields={fields}>
        <RecordFields title="Basics" description="What it is" fields={['title']} />
      </Harness>,
    )
    expect(screen.getByRole('region', {name: 'Basics'})).toContainElement(screen.getByLabelText('Title'))
    expect(screen.getByText('What it is')).toBeInTheDocument()
  })
})

describe('formatted text that reads', () => {
  it('shows the placeholder of its place as its empty text', async () => {
    const fields = defineFields<Values>([{id: 'notes', label: 'Notes', type: 'richText'}])
    renderWithUi(<Harness fields={fields} record={{notes: ''}} entries={[{field: 'notes', readOnly: true, placeholder: 'Add a note…'}]} />)
    expect(await screen.findByText('Add a note…')).toBeInTheDocument()
    expect(screen.queryByText('No text')).toBeNull()
  })
})

describe('FieldInput without a form', () => {
  it('keeps a select with options as a plain list', () => {
    function Plain() {
      const [value, setValue] = useState<unknown>(null)
      const [field] = defineFields<Values>([{id: 'kind', label: 'Kind', type: 'select', options: KINDS}])
      return <FieldInput field={field} value={value} onChange={setValue} aria-label="Kind" />
    }
    render(<Plain />)
    expect(screen.getByRole('combobox', {name: 'Kind'})).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('combobox', {name: 'Kind'}), {key: 'Enter'})
  })
})
