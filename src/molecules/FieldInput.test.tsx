import {useState} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {act, screen, waitFor, within} from '@testing-library/react'
import {renderWithUi} from '../testing'
import {de} from '../i18n/de'
import {recordField as recordFieldDe} from '../i18n/de/recordField'
import {defineFields, type FieldDefinition, type FieldOption, type FieldReference} from '../lib/fields'
import type {FieldEdgeActions, FieldActionEntry} from '../lib/form'
import type {FieldInputProps} from '../lib/record-components'
import {FieldActions, FieldInput, multiSelectInputOf} from './FieldInput'
import {FormField} from './FormField'

type Row = Record<string, unknown>

const STATUS: FieldOption[] = [
  {value: 'open', label: 'Open'},
  {value: 'done', label: 'Done'},
]

const LISTS: Record<string, FieldOption[]> = {
  sales: [
    {value: 'leads', label: 'Leads'},
    {value: 'deals', label: 'Deals'},
  ],
  ops: [{value: 'tickets', label: 'Tickets'}],
}

const PEOPLE: FieldReference[] = [
  {id: 'ana', label: 'Ana Lima'},
  {id: 'ben', label: 'Ben Okafor'},
]

const fields = defineFields<Row>([
  {id: 'title', label: 'Title', type: 'text'},
  {id: 'notes', label: 'Notes', type: 'richText'},
  {id: 'count', label: 'Count', type: 'number'},
  {id: 'budget', label: 'Budget', type: 'currency', currency: 'EUR'},
  {id: 'share', label: 'Share', type: 'percent'},
  {id: 'effort', label: 'Effort', type: 'duration'},
  {id: 'due', label: 'Due', type: 'date'},
  {id: 'start', label: 'Start', type: 'time'},
  {id: 'period', label: 'Period', type: 'month'},
  {id: 'span', label: 'Span', type: 'dateRange'},
  {id: 'status', label: 'Status', type: 'select', options: STATUS},
  {id: 'labels', label: 'Labels', type: 'multiSelect', options: STATUS},
  {id: 'tags', label: 'Tags', type: 'multiSelect', options: STATUS, create: label => ({value: label.toLowerCase(), label})},
  {id: 'customer', label: 'Customer', type: 'reference', options: [{id: 'acme', label: 'Acme'}]},
  {id: 'owner', label: 'Owner', type: 'person', options: PEOPLE},
  {id: 'billable', label: 'Billable', type: 'boolean'},
  {id: 'files', label: 'Files', type: 'files', upload: async files => files.map(file => ({id: file.name, name: file.name}))},
])

function fieldOf(id: string): FieldDefinition<Row> {
  const field = fields.find(candidate => candidate.id === id)
  if (!field) throw new Error(id)
  return field
}

const EMPTY: Record<string, unknown> = {
  title: '',
  notes: '',
  count: null,
  budget: null,
  share: null,
  effort: null,
  due: null,
  start: null,
  period: null,
  span: {from: null, to: null},
  status: null,
  labels: [],
  tags: [],
  customer: null,
  owner: null,
  billable: false,
  files: [],
}

function Controlled({
  field,
  initial,
  onChange,
  ...props
}: Omit<FieldInputProps<Row>, 'value' | 'onChange'> & {initial?: unknown; onChange?: (value: unknown) => void}) {
  const [value, setValue] = useState<unknown>(initial === undefined ? EMPTY[field.id] : initial)
  return (
    <>
      <FieldInput
        field={field}
        aria-label={field.label}
        {...props}
        value={value}
        onChange={next => {
          setValue(next)
          onChange?.(next)
        }}
      />
      <button type="button">Outside</button>
    </>
  )
}

/** Lets the focus-leave timer run. */
async function settle() {
  await act(async () => new Promise(resolve => setTimeout(resolve, 5)))
}

describe('FieldInput finds the input of every field type', () => {
  const cases: Array<[string, () => HTMLElement | Promise<HTMLElement>]> = [
    ['title', () => screen.getByRole('textbox', {name: 'Title'})],
    ['notes', () => screen.findByRole('textbox', {name: 'Notes'})],
    ['count', () => screen.getByRole('textbox', {name: 'Count'})],
    ['budget', () => screen.getByRole('textbox', {name: 'Budget'})],
    ['share', () => screen.getByRole('textbox', {name: 'Share'})],
    ['effort', () => screen.getByRole('textbox', {name: 'Effort'})],
    ['due', () => screen.getByRole('button', {name: /^Due/})],
    ['start', () => screen.getByRole('textbox', {name: 'Start'})],
    ['period', () => screen.getByRole('button', {name: /^Period/})],
    ['span', () => screen.getByRole('button', {name: /^Span/})],
    ['status', () => screen.getByRole('combobox', {name: 'Status'})],
    ['labels', () => screen.getByRole('combobox', {name: 'Labels'})],
    ['tags', () => screen.getByRole('combobox', {name: 'Tags'})],
    ['customer', () => screen.getByRole('combobox', {name: 'Customer'})],
    ['owner', () => screen.getByRole('combobox', {name: 'Owner'})],
    ['billable', () => screen.getByRole('checkbox', {name: 'Billable'})],
    ['files', () => screen.getByRole('group', {name: 'Files'})],
  ]

  it('covers every field type of the definitions', () => {
    expect(new Set(cases.map(([id]) => fieldOf(id).type)).size).toBe(16)
  })

  it.each(cases)('%s', async (id, find) => {
    renderWithUi(<Controlled field={fieldOf(id)} />)
    expect(await find()).toBeInTheDocument()
  })

  it('chooses tags for a multi select with create and a list without, unless input says otherwise', () => {
    expect(multiSelectInputOf(fieldOf('labels'))).toBe('list')
    expect(multiSelectInputOf(fieldOf('tags'))).toBe('tags')
    expect(multiSelectInputOf({...fieldOf('tags'), input: 'list'} as FieldDefinition<Row>)).toBe('list')
  })
})

describe('FieldInput commits when the user is done', () => {
  it('commits text on Enter and on leaving, not on every keystroke', async () => {
    const onCommit = vi.fn()
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled field={fieldOf('title')} onCommit={onCommit} onChange={onChange} />)
    await user.type(screen.getByRole('textbox', {name: 'Title'}), 'Hello')
    expect(onChange).toHaveBeenLastCalledWith('Hello')
    expect(onCommit).not.toHaveBeenCalled()
    await user.keyboard('{Enter}')
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1))
    await user.click(screen.getByRole('button', {name: 'Outside'}))
    await settle()
    expect(onCommit).toHaveBeenCalledTimes(1)
    await user.type(screen.getByRole('textbox', {name: 'Title'}), '!')
    await user.click(screen.getByRole('button', {name: 'Outside'}))
    await settle()
    expect(onCommit).toHaveBeenCalledTimes(2)
  })

  it('calls onBlur once the focus has left the field', async () => {
    const onBlur = vi.fn()
    const {user} = renderWithUi(<Controlled field={fieldOf('title')} onBlur={onBlur} />)
    await user.click(screen.getByRole('textbox', {name: 'Title'}))
    await user.click(screen.getByRole('button', {name: 'Outside'}))
    await settle()
    expect(onBlur).toHaveBeenCalledTimes(1)
  })

  it('commits a number after it parsed it and not text it cannot read', async () => {
    const onCommit = vi.fn()
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled field={fieldOf('count')} onCommit={onCommit} onChange={onChange} />)
    const input = screen.getByRole('textbox', {name: 'Count'})
    await user.type(input, 'abc{Enter}')
    await settle()
    expect(onCommit).not.toHaveBeenCalled()
    await user.clear(input)
    await user.type(input, '42{Enter}')
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1))
    expect(onChange).toHaveBeenLastCalledWith(42)
  })

  it('commits a select on choosing', async () => {
    const onCommit = vi.fn()
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled field={fieldOf('status')} onCommit={onCommit} onChange={onChange} />)
    await user.click(screen.getByRole('combobox', {name: 'Status'}))
    await user.click(await screen.findByRole('option', {name: 'Done'}))
    expect(onChange).toHaveBeenLastCalledWith('done')
    expect(onCommit).toHaveBeenCalledTimes(1)
  })

  it('commits a date on choosing', async () => {
    const onCommit = vi.fn()
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled field={fieldOf('due')} onCommit={onCommit} onChange={onChange} />)
    await user.click(screen.getByRole('button', {name: /^Due/}))
    await user.click(await screen.findByRole('button', {name: /^Today(?!,)/}))
    expect(onChange).toHaveBeenCalledWith(expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/))
    expect(onCommit).toHaveBeenCalledTimes(1)
  })

  it('commits a date range once both ends are set', async () => {
    const onCommit = vi.fn()
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled field={fieldOf('span')} onCommit={onCommit} onChange={onChange} />)
    await user.click(screen.getByRole('button', {name: /^Span/}))
    await user.click(within(await screen.findByRole('group', {name: 'Quick ranges'})).getByRole('button', {name: 'Last month'}))
    expect(onChange).toHaveBeenLastCalledWith({from: expect.any(String), to: expect.any(String)})
    expect(onCommit).toHaveBeenCalledTimes(1)
  })

  it('commits a multi select when the focus leaves it with its list, not on each toggle', async () => {
    const onCommit = vi.fn()
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled field={fieldOf('labels')} onCommit={onCommit} onChange={onChange} />)
    await user.click(screen.getByRole('combobox', {name: 'Labels'}))
    await user.click(await screen.findByRole('option', {name: /Open/}))
    await user.click(screen.getByRole('option', {name: /Done/}))
    await settle()
    expect(onChange).toHaveBeenLastCalledWith(['open', 'done'])
    expect(onCommit).not.toHaveBeenCalled()
    await user.keyboard('{Escape}')
    await settle()
    expect(onCommit).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', {name: 'Outside'}))
    await settle()
    expect(onCommit).toHaveBeenCalledTimes(1)
  })

  it('creates a tag and commits on leaving', async () => {
    const onCommit = vi.fn()
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled field={fieldOf('tags')} onCommit={onCommit} onChange={onChange} />)
    await user.type(screen.getByRole('combobox', {name: 'Tags'}), 'Urgent{Enter}')
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(['urgent']))
    expect(onCommit).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', {name: 'Outside'}))
    await settle()
    expect(onCommit).toHaveBeenCalledTimes(1)
  })

  it('commits a yes/no field on toggling', async () => {
    const onCommit = vi.fn()
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled field={fieldOf('billable')} onCommit={onCommit} onChange={onChange} />)
    await user.click(screen.getByRole('checkbox', {name: 'Billable'}))
    expect(onChange).toHaveBeenLastCalledWith(true)
    expect(onCommit).toHaveBeenCalledTimes(1)
  })

  it('commits a reference on choosing and keeps the whole record', async () => {
    const onCommit = vi.fn()
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled field={fieldOf('owner')} onCommit={onCommit} onChange={onChange} />)
    await user.click(screen.getByRole('combobox', {name: 'Owner'}))
    await user.click(await screen.findByRole('option', {name: /Ben Okafor/}))
    expect(onChange).toHaveBeenLastCalledWith(PEOPLE[1])
    expect(onCommit).toHaveBeenCalledTimes(1)
  })

  it('commits files after an upload', async () => {
    const onCommit = vi.fn()
    const onChange = vi.fn()
    const {container, user} = renderWithUi(<Controlled field={fieldOf('files')} onCommit={onCommit} onChange={onChange} />)
    await user.upload(container.querySelector('input[type="file"]') as HTMLInputElement, new File(['x'], 'a.pdf'))
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith([{id: 'a.pdf', name: 'a.pdf'}]))
    expect(onCommit).toHaveBeenCalledTimes(1)
  })
})

describe('FieldInput with dependent fields', () => {
  const list = defineFields<Row>([
    {id: 'list', label: 'List', type: 'select', dependsOn: 'area', options: [], optionsFor: context => LISTS[String(context.area)] ?? []},
  ])[0]

  it('offers the options for the value of the field it depends on', async () => {
    const {user, rerender} = renderWithUi(<FieldInput field={list} value={null} onChange={() => {}} context={{area: 'sales'}} aria-label="List" />)
    await user.click(screen.getByRole('combobox', {name: 'List'}))
    expect((await screen.findAllByRole('option')).map(option => option.textContent)).toEqual(['Leads', 'Deals'])
    await user.keyboard('{Escape}')
    rerender(<FieldInput field={list} value={null} onChange={() => {}} context={{area: 'ops'}} aria-label="List" />)
    await user.click(screen.getByRole('combobox', {name: 'List'}))
    expect((await screen.findAllByRole('option')).map(option => option.textContent)).toEqual(['Tickets'])
  })

  it('hands the context to loadOptions of a reference', async () => {
    const loadOptions = vi.fn(async () => [{id: 'x', label: 'Xenia'}])
    const contact = defineFields<Row>([{id: 'contact', label: 'Contact', type: 'reference', dependsOn: 'customer', loadOptions}])[0]
    const {user} = renderWithUi(<FieldInput field={contact} value={null} onChange={() => {}} context={{customer: {id: 'acme', label: 'Acme'}}} aria-label="Contact" />)
    await user.click(screen.getByRole('combobox', {name: 'Contact'}))
    await screen.findByRole('option', {name: /Xenia/})
    expect(loadOptions).toHaveBeenCalledWith('', {customer: {id: 'acme', label: 'Acme'}})
  })

  it('hands the focus the field was given to an editor that mounts after it, not to its toolbar', async () => {
    renderWithUi(<Controlled field={fieldOf('notes')} aria-label="Notes" />)
    const root = document.querySelector<HTMLElement>('[data-slot="field-input"][data-type="richText"]')!
    act(() => root.focus())
    await waitFor(() => expect(root.querySelector('[contenteditable="true"]')).toHaveFocus())
  })

  it('lists the candidates of a reference in the groups of the field, with their second line', async () => {
    const onChange = vi.fn()
    const target = defineFields<Row>([
      {
        id: 'target',
        label: 'Target',
        type: 'reference',
        groups: [
          {id: 'cluster', label: 'Clusters'},
          {id: 'mission', label: 'Missions'},
        ],
        options: [
          {id: 'm1', label: 'Launch the shop', group: 'mission'},
          {id: 'c1', label: 'Valves', group: 'cluster', description: 'Plant North'},
        ],
      },
    ])[0]
    const {user} = renderWithUi(<FieldInput field={target} value={null} onChange={onChange} aria-label="Target" />)
    await user.click(screen.getByRole('combobox', {name: 'Target'}))
    const clusters = screen.getByRole('group', {name: 'Clusters'})
    expect(within(clusters).getByRole('option', {name: /Valves/})).toHaveTextContent('Plant North')
    await user.click(within(screen.getByRole('group', {name: 'Missions'})).getByRole('option', {name: 'Launch the shop'}))
    expect(onChange).toHaveBeenCalledWith({id: 'm1', label: 'Launch the shop', group: 'mission'})
  })
})

describe('FieldInput as a chip', () => {
  it('opens a popover with the input from a compact chip; Enter commits and closes', async () => {
    const onCommit = vi.fn()
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled field={fieldOf('effort')} appearance="chip" initial={90} onCommit={onCommit} onChange={onChange} />)
    const chip = screen.getByRole('button', {name: 'Effort: 1:30'})
    expect(chip).toHaveAttribute('aria-haspopup', 'dialog')
    await user.click(chip)
    const dialog = await screen.findByRole('dialog', {name: 'Effort'})
    const input = within(dialog).getByRole('textbox', {name: 'Effort'})
    await waitFor(() => expect(input).toHaveFocus())
    await user.clear(input)
    await user.type(input, '2:15{Enter}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(onChange).toHaveBeenLastCalledWith(135)
    expect(onCommit).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', {name: 'Effort: 2:15'})).toBeInTheDocument()
  })

  it('restores the value the popover opened with on Escape, without a commit', async () => {
    const onCommit = vi.fn()
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled field={fieldOf('title')} appearance="chip" initial="Draft" onCommit={onCommit} onChange={onChange} />)
    await user.click(screen.getByRole('button', {name: 'Title: Draft'}))
    const input = within(await screen.findByRole('dialog')).getByRole('textbox')
    await user.type(input, ' two')
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(onChange).toHaveBeenLastCalledWith('Draft')
    expect(onCommit).not.toHaveBeenCalled()
  })

  it('shows the field label while empty', () => {
    renderWithUi(<Controlled field={fieldOf('count')} appearance="chip" />)
    expect(screen.getByRole('button', {name: 'Count'})).toHaveTextContent('Count')
  })

  it('opens the options of a select as a menu with a check at the chosen one and commits the choice', async () => {
    const onCommit = vi.fn()
    const {user} = renderWithUi(<Controlled field={fieldOf('status')} appearance="chip" initial="open" onCommit={onCommit} />)
    await user.click(screen.getByRole('button', {name: 'Status: Open'}))
    const menu = await screen.findByRole('menu', {name: 'Status'})
    expect(within(menu).getByRole('menuitemradio', {name: 'Open'})).toHaveAttribute('aria-checked', 'true')
    await user.click(within(menu).getByRole('menuitemradio', {name: 'Done'}))
    expect(onCommit).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', {name: 'Status: Done'})).toBeInTheDocument()
  })

  it('chooses an option of the menu with the keyboard', async () => {
    const onCommit = vi.fn()
    const {user} = renderWithUi(<Controlled field={fieldOf('status')} appearance="chip" initial="open" onCommit={onCommit} />)
    screen.getByRole('button', {name: 'Status: Open'}).focus()
    await user.keyboard('{Enter}')
    await screen.findByRole('menu', {name: 'Status'})
    await user.keyboard('{ArrowDown}{Enter}')
    expect(onCommit).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('offers a check box per option for a multi select and commits when it closes', async () => {
    const onCommit = vi.fn()
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled field={fieldOf('labels')} appearance="chip" onCommit={onCommit} onChange={onChange} />)
    await user.click(screen.getByRole('button', {name: 'Labels'}))
    const group = await screen.findByRole('group', {name: 'Labels'})
    await user.click(within(group).getByRole('checkbox', {name: 'Done'}))
    expect(onChange).toHaveBeenLastCalledWith(['done'])
    expect(onCommit).not.toHaveBeenCalled()
    await user.keyboard('{Tab}')
    await user.click(screen.getByRole('button', {name: 'Outside'}))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(onCommit).toHaveBeenCalledTimes(1)
  })

  it('shows a boolean as a toggle chip', async () => {
    const onCommit = vi.fn()
    const {user} = renderWithUi(<Controlled field={fieldOf('billable')} appearance="chip" onCommit={onCommit} />)
    const chip = screen.getByRole('button', {name: 'Billable'})
    expect(chip).toHaveAttribute('aria-pressed', 'false')
    await user.click(chip)
    expect(chip).toHaveAttribute('aria-pressed', 'true')
    expect(onCommit).toHaveBeenCalledTimes(1)
  })

  it('shows a date as a compact picker', () => {
    renderWithUi(<Controlled field={fieldOf('due')} appearance="chip" initial="2026-05-19" />)
    expect(screen.getByRole('button', {name: 'Due May 19, 2026'})).toBeInTheDocument()
  })

  it('shows a rating as its dots, small, and names the chip by them', async () => {
    const weight = defineFields<Row>([{id: 'weight', label: 'Weight', type: 'number', input: 'rating', max: 4}])[0]!
    const onCommit = vi.fn()
    const {user} = renderWithUi(<Controlled field={weight} appearance="chip" initial={3} onCommit={onCommit} />)
    const chip = screen.getByRole('button', {name: 'Weight: 3 of 4'})
    expect(chip).not.toHaveTextContent('3')
    const dots = chip.querySelector('[data-slot="weight-dots"]')!
    expect(dots).toHaveAttribute('data-size', 'sm')
    expect(dots).toHaveAttribute('aria-hidden', 'true')
    expect(dots.querySelectorAll('[data-filled]')).toHaveLength(3)
    await user.click(chip)
    const group = within(await screen.findByRole('dialog', {name: 'Weight'})).getByRole('radiogroup')
    await user.click(within(group).getByRole('radio', {name: '1 of 4'}))
    expect(onCommit).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', {name: 'Weight: 1 of 4'}).querySelectorAll('[data-filled]')).toHaveLength(1)
  })

  it('shows an empty rating by the field label', () => {
    const weight = defineFields<Row>([{id: 'weight', label: 'Weight', type: 'number', input: 'rating'}])[0]!
    renderWithUi(<Controlled field={weight} appearance="chip" initial={null} />)
    const chip = screen.getByRole('button', {name: 'Weight'})
    expect(chip).toHaveTextContent('Weight')
    expect(chip.querySelector('[data-slot="weight-dots"]')).toBeNull()
  })

  it('names the clear control of every picker with the label of the action clear', () => {
    renderWithUi(
      <>
        <Controlled field={fieldOf('due')} appearance="chip" initial="2026-05-19" actions={['clear']} />
        <Controlled field={fieldOf('period')} appearance="chip" initial="2026-05" actions={['clear']} />
        <Controlled field={fieldOf('span')} appearance="chip" initial={{from: '2026-05-04', to: '2026-05-08'}} actions={['clear']} />
        <Controlled field={fieldOf('owner')} appearance="chip" initial={PEOPLE[0]} actions={['clear']} />
      </>,
    )
    expect(screen.getAllByRole('button', {name: 'Clear'})).toHaveLength(4)
    expect(screen.queryByRole('button', {name: /^Clear (date|month|range)$/})).toBeNull()
  })

  it('names them in German as the action at the field: Leeren', () => {
    renderWithUi(<Controlled field={fieldOf('due')} appearance="chip" initial="2026-05-19" actions={['clear']} />, {messages: de.messages})
    expect(screen.getByRole('button', {name: 'Leeren'})).toBeInTheDocument()
    expect(screen.queryByRole('button', {name: 'Datum löschen'})).toBeNull()
  })

  it('names the clear control of a month and a range in the field form with the same label', () => {
    renderWithUi(
      <>
        <Controlled field={fieldOf('period')} initial="2026-05" />
        <Controlled field={fieldOf('span')} initial={{from: '2026-05-04', to: '2026-05-08'}} />
      </>,
    )
    expect(screen.getAllByRole('button', {name: 'Clear'})).toHaveLength(2)
  })
})

describe('FieldInput in a FormField', () => {
  it('takes the id of the surrounding FormField so the label names the input', () => {
    renderWithUi(
      <FormField label="Subject">
        <FieldInput field={fieldOf('title')} value="" onChange={() => {}} />
      </FormField>,
    )
    expect(screen.getByRole('textbox', {name: 'Subject'})).toBeInTheDocument()
  })

  it('hands the focus of its element to the input, past the chips of tags', () => {
    let element: HTMLDivElement | null = null
    renderWithUi(
      <FieldInput
        ref={node => {
          element = node
        }}
        field={fieldOf('tags')}
        value={['open']}
        onChange={() => {}}
        aria-label="Tags"
      />,
    )
    act(() => element?.focus())
    expect(screen.getByRole('combobox', {name: 'Tags'})).toHaveFocus()
  })

  it('marks the input invalid and disabled', () => {
    renderWithUi(<Controlled field={fieldOf('title')} invalid disabled aria-describedby="error" />)
    const input = screen.getByRole('textbox', {name: 'Title'})
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAttribute('aria-describedby', 'error')
    expect(input).toBeDisabled()
  })
})

describe('FieldInput in the field form', () => {
  it('has no clear control inside any picker: `clear` stands beside the field', () => {
    renderWithUi(
      <>
        <Controlled field={fieldOf('due')} initial="2026-05-19" actions={['clear']} />
        <Controlled field={fieldOf('owner')} initial={PEOPLE[0]} actions={['clear']} />
        <Controlled field={fieldOf('status')} initial="open" actions={['clear']} />
        <Controlled field={fieldOf('period')} initial="2026-05" actions={['clear']} />
        <Controlled field={fieldOf('span')} initial={{from: '2026-05-04', to: '2026-05-08'}} actions={['clear']} />
      </>,
    )
    expect(screen.queryAllByRole('button', {name: 'Clear'})).toHaveLength(0)
  })

  it('edits a yes/no field with a check box, 16 px, whose hint stays clickable', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled field={fieldOf('billable')} placeholder="Charged to the customer" onChange={onChange} />)
    const box = screen.getByRole('checkbox', {name: 'Billable'})
    expect(screen.queryByRole('switch')).toBeNull()
    expect(box).toHaveClass('size-4', 'rounded-[4.5px]', 'border-[1.5px]')
    await user.click(screen.getByText('Charged to the customer'))
    expect(onChange).toHaveBeenLastCalledWith(true)
  })

  it('shows a select with `input: scale` as a track of equal cells with a dot each, the chosen one in its level', async () => {
    const priority = defineFields<Row>([
      {
        id: 'priority',
        label: 'Priority',
        type: 'select',
        role: 'priority',
        input: 'scale',
        options: [1, 2, 3, 4, 5].map(level => ({value: String(level), label: String(level), pressure: level as 1 | 2 | 3 | 4 | 5})),
      },
    ])[0]!
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled field={priority} initial="2" onChange={onChange} />)
    const scale = screen.getByRole('radiogroup', {name: 'Priority'})
    expect(scale).toHaveClass('h-field', 'bg-field', 'border-input')
    const cells = within(scale).getAllByRole('radio')
    expect(cells.map(cell => cell.textContent)).toEqual(['1', '2', '3', '4', '5'])
    expect(scale.querySelectorAll('[data-slot="pressure-dot"]')).toHaveLength(5)
    expect(cells[1]).toHaveAttribute('aria-checked', 'true')
    expect(cells[1]).toHaveClass('tint-pressure-2', 'data-[on=true]:text-(--role-text)')
    const thumb = scale.querySelector('[data-slot="thumb"]')
    expect(thumb).toHaveClass('tint-pressure-2', 'fill-chosen')
    expect(thumb).not.toHaveClass('bg-card', 'ring-1')
    cells[1]!.focus()
    await user.keyboard('{ArrowRight}')
    expect(onChange).toHaveBeenLastCalledWith('3')
  })
})

describe('FieldActions', () => {
  function Actions({
    field,
    initial,
    actions,
    menuActions,
    onCommit,
  }: {
    field: FieldDefinition<Row>
    initial: unknown
    actions?: FieldEdgeActions
    menuActions?: readonly FieldActionEntry[]
    onCommit?: () => void
  }) {
    const [value, setValue] = useState(initial)
    return (
      <>
        <output data-testid="value">{JSON.stringify(value)}</output>
        <FieldActions field={field} value={value} onChange={setValue} onCommit={onCommit} actions={actions} menuActions={menuActions} now={() => new Date(2026, 4, 19, 9, 5)} />
      </>
    )
  }

  it('clears the field and sets today, this month or the current time', async () => {
    const onCommit = vi.fn()
    const {user} = renderWithUi(<Actions field={fieldOf('due')} initial="2026-01-02" actions={['now', 'clear']} onCommit={onCommit} />)
    await user.click(screen.getByRole('button', {name: 'Clear'}))
    expect(screen.getByTestId('value')).toHaveTextContent('null')
    expect(screen.getByRole('button', {name: 'Clear'})).toBeDisabled()
    await user.click(screen.getByRole('button', {name: 'Today'}))
    expect(screen.getByTestId('value')).toHaveTextContent('"2026-05-19"')
    expect(onCommit).toHaveBeenCalledTimes(2)
  })

  it('names now after the field type', async () => {
    const {user, unmount} = renderWithUi(<Actions field={fieldOf('period')} initial={null} actions={['now']} />)
    await user.click(screen.getByRole('button', {name: 'This month'}))
    expect(screen.getByTestId('value')).toHaveTextContent('"2026-05"')
    unmount()
    renderWithUi(<Actions field={fieldOf('start')} initial={null} actions={['now']} />)
    await user.click(screen.getByRole('button', {name: 'Now'}))
    expect(screen.getByTestId('value')).toHaveTextContent('"09:05"')
  })

  it('leaves out now where it does not apply and renders nothing without actions', () => {
    const {container} = renderWithUi(<Actions field={fieldOf('title')} initial="x" actions={['now']} />)
    expect(container.querySelector('[data-slot="field-actions"]')).toBeNull()
  })

  it('runs an app action with the field name, values and a setValue that commits', async () => {
    const onCommit = vi.fn()
    const run = vi.fn(({setValue}: {setValue: (value: unknown) => void}) => setValue('Generated'))
    const {user} = renderWithUi(<Actions field={fieldOf('title')} initial="" actions={[{id: 'generate', label: 'Generate', run}]} onCommit={onCommit} />)
    await user.click(screen.getByRole('button', {name: 'Generate'}))
    expect(run).toHaveBeenCalledWith(expect.objectContaining({name: 'title', value: '', values: {title: ''}}))
    expect(screen.getByTestId('value')).toHaveTextContent('"Generated"')
    expect(onCommit).toHaveBeenCalledTimes(1)
  })

  it('puts further actions into a menu', async () => {
    const run = vi.fn()
    const {user, container} = renderWithUi(<Actions field={fieldOf('due')} initial="2026-01-02" actions={['now']} menuActions={['clear', {id: 'copy', label: 'Copy from parent', run}]} />)
    const wide = container.querySelector('[data-slot="field-actions"]') as HTMLElement
    await user.click(within(wide).getAllByRole('button', {name: 'More actions'})[0]!)
    expect(await screen.findAllByRole('menuitem')).toHaveLength(2)
    await user.click(screen.getByRole('menuitem', {name: 'Copy from parent'}))
    expect(run).toHaveBeenCalled()
  })

  it('collapses its edge actions into one menu inside a narrow container', async () => {
    const onCommit = vi.fn()
    const {user, container} = renderWithUi(<Actions field={fieldOf('due')} initial={null} actions={['now', 'clear']} menuActions={[{id: 'copy', label: 'Copy from parent', run: vi.fn()}]} onCommit={onCommit} />)
    expect(screen.getByRole('button', {name: 'Today'})).toHaveClass('@max-[16rem]:hidden')
    const collapsed = container.querySelector('[data-slot="field-actions-collapsed"]') as HTMLElement
    expect(collapsed).toHaveClass('hidden', '@max-[16rem]:contents')
    await user.click(within(collapsed).getByRole('button', {name: 'More actions'}))
    expect((await screen.findAllByRole('menuitem')).map(item => item.textContent)).toEqual(['Today', 'Clear', 'Copy from parent'])
    await user.click(screen.getByRole('menuitem', {name: 'Today'}))
    expect(screen.getByTestId('value')).toHaveTextContent('"2026-05-19"')
    expect(onCommit).toHaveBeenCalledTimes(1)
  })

  it('reads its labels from the app-wide messages of recordField', () => {
    renderWithUi(<Actions field={fieldOf('due')} initial="2026-01-02" actions={['now', 'clear']} />, {messages: {recordField: recordFieldDe}})
    expect(screen.getByRole('button', {name: 'Heute'})).toBeInTheDocument()
    expect(screen.getByRole('button', {name: 'Leeren'})).toBeInTheDocument()
  })

  it('stands beside the field as ghost buttons of the height of a field, an icon each and a title', () => {
    const {container} = renderWithUi(<Actions field={fieldOf('due')} initial={null} actions={['now', 'tomorrow', 'clear']} />)
    const row = container.querySelector('[data-slot="field-actions"]')!
    expect(row).toHaveClass('gap-0.5')
    const buttons = Array.from(row.querySelectorAll<HTMLElement>(':scope > [data-slot="field-action"]'))
    expect(buttons.map(button => button.getAttribute('aria-label'))).toEqual(['Today', 'Tomorrow', 'Clear'])
    for (const button of buttons) {
      expect(button).toHaveClass('h-field', 'w-7', 'hover:bg-field')
      expect(button).toHaveAttribute('title', button.getAttribute('aria-label')!)
      expect(button.querySelector('svg')).not.toBeNull()
    }
  })

  it('sets tomorrow on a date', async () => {
    const {user} = renderWithUi(<Actions field={fieldOf('due')} initial={null} actions={['tomorrow']} />)
    await user.click(screen.getByRole('button', {name: 'Tomorrow'}))
    expect(screen.getByTestId('value')).toHaveTextContent('"2026-05-20"')
  })

  it('names tomorrow in German: Morgen', () => {
    renderWithUi(<Actions field={fieldOf('due')} initial={null} actions={['tomorrow']} />, {messages: de.messages})
    expect(screen.getByRole('button', {name: 'Morgen'})).toBeInTheDocument()
  })

  it('sets the signed-in person with me, and offers it only while the providers know one', async () => {
    const {user, unmount} = renderWithUi(<Actions field={fieldOf('owner')} initial={null} actions={['me', 'clear']} />, {providers: {currentPerson: PEOPLE[1]}})
    await user.click(screen.getByRole('button', {name: 'Me'}))
    expect(screen.getByTestId('value')).toHaveTextContent(JSON.stringify(PEOPLE[1]))
    expect(screen.getByRole('button', {name: 'Me'})).toBeDisabled()
    unmount()
    renderWithUi(<Actions field={fieldOf('owner')} initial={null} actions={['me', 'clear']} />)
    expect(screen.queryByRole('button', {name: 'Me'})).toBeNull()
    expect(screen.getByRole('button', {name: 'Clear'})).toBeInTheDocument()
  })

  it('leaves out me on a field that is no person and names it Ich in German', () => {
    const {unmount} = renderWithUi(<Actions field={fieldOf('due')} initial={null} actions={['me']} />, {providers: {currentPerson: PEOPLE[0]}})
    expect(screen.queryByRole('button', {name: 'Me'})).toBeNull()
    unmount()
    renderWithUi(<Actions field={fieldOf('owner')} initial={null} actions={['me']} />, {providers: {currentPerson: PEOPLE[0]}, messages: de.messages})
    expect(screen.getByRole('button', {name: 'Ich'})).toBeInTheDocument()
  })

  it('shows an action with `pressed` as a toggle that reads as pressed while it returns true', async () => {
    function Toggle() {
      const [all, setAll] = useState(false)
      return <Actions field={fieldOf('customer')} initial={null} actions={[{id: 'all', label: 'Show all', pressed: () => all, run: () => setAll(shown => !shown)}]} />
    }
    const {user} = renderWithUi(<Toggle />)
    const toggle = screen.getByRole('button', {name: 'Show all'})
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    expect(toggle).toHaveTextContent('Show all')
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    expect(toggle).toHaveClass('aria-pressed:bg-field')
  })

  it('does not give a plain action `aria-pressed`', () => {
    renderWithUi(<Actions field={fieldOf('title')} initial="" actions={[{id: 'generate', label: 'Generate', run: vi.fn()}]} />)
    expect(screen.getByRole('button', {name: 'Generate'})).not.toHaveAttribute('aria-pressed')
  })

  it('keeps the third action beside the field and puts the fourth behind the menu button in the same row', () => {
    const run = vi.fn()
    const {container} = renderWithUi(<Actions field={fieldOf('due')} initial={null} actions={['now', 'tomorrow', {id: 'x', label: 'Extra', run}]} menuActions={['clear']} />)
    const row = container.querySelector('[data-slot="field-actions"]')!
    expect(Array.from(row.querySelectorAll(':scope > [data-slot="field-action"]')).map(button => button.getAttribute('aria-label') ?? button.textContent)).toEqual(['Today', 'Tomorrow', 'Extra', 'More actions'])
  })
})
