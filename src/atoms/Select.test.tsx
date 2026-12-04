import {describe, expect, it, vi} from 'vitest'
import {screen} from '@testing-library/react'
import {renderWithUi} from '../testing'
import {FormField} from '../molecules/FormField'
import {axeFindings} from '../internal/axe'
import {Select} from './Select'

const OPTIONS = [
  {value: 'open', label: 'Open'},
  {value: 'done', label: 'Done', meta: 'D'},
  {value: 'blocked', label: 'Blocked', disabled: true},
] as const

type Status = (typeof OPTIONS)[number]['value']

describe('Select', () => {
  it('renders the field look at lg by default and takes the id from FormField', () => {
    renderWithUi(
      <FormField label="Status">
        <Select<Status> value={null} onChange={() => {}} options={OPTIONS} placeholder="Pick a status" />
      </FormField>,
    )
    const trigger = screen.getByRole('combobox', {name: 'Status'})
    expect(trigger).toHaveClass('field-shell', 'focus-ring')
    expect(trigger).not.toHaveClass('h-10')
    expect(trigger).toHaveTextContent('Pick a status')
  })

  it('adds the lg height only for an explicit size', () => {
    renderWithUi(<Select<Status> value="open" onChange={() => {}} options={OPTIONS} size="lg" />)
    expect(screen.getByRole('combobox')).toHaveClass('h-10')
  })

  it('maps size onto the control scale for both variants', () => {
    const {rerender} = renderWithUi(
      <Select<Status> value="open" onChange={() => {}} options={OPTIONS} size="md" />,
    )
    expect(screen.getByRole('combobox')).toHaveClass('h-7.5')
    rerender(<Select<Status> variant="pill" value="open" onChange={() => {}} options={OPTIONS} />)
    expect(screen.getByRole('combobox')).toHaveClass('h-6.5')
    rerender(<Select<Status> variant="pill" size="md" value="open" onChange={() => {}} options={OPTIONS} />)
    expect(screen.getByRole('combobox')).toHaveClass('h-7.5')
  })

  it('draws the sm pill in the chip form with a flush well that is 24 px square', () => {
    renderWithUi(
      <Select.Root value="open" onValueChange={() => {}}>
        <Select.Trigger variant="pill" aria-label="Status" leading={<Select.TriggerIcon>i</Select.TriggerIcon>}>
          Open
        </Select.Trigger>
        <Select.Content>
          <Select.Item value="open">Open</Select.Item>
        </Select.Content>
      </Select.Root>,
    )
    expect(screen.getByRole('combobox')).toHaveClass('h-6.5', 'rounded-control', 'border', 'caption', 'font-medium', 'pl-0', 'overflow-hidden')
    expect(document.querySelector('[data-slot="select-trigger-icon"]')).toHaveClass('size-6', 'aspect-square', 'shrink-0', 'surface-sunken')
  })

  it('hides the pill label below the compactBelow breakpoint', () => {
    const {container} = renderWithUi(
      <Select<Status> variant="pill" compactBelow="md" value="open" onChange={() => {}} options={OPTIONS} />,
    )
    const label = container.querySelector('[data-slot="select-label"]')
    expect(label).toHaveClass('hidden', 'md:inline-flex')
  })

  it('prefixes the pill aria-label with clearLabel and passes rest props to the trigger', () => {
    renderWithUi(
      <Select<Status>
        variant="pill"
        value="open"
        onChange={() => {}}
        options={OPTIONS}
        clearLabel="All statuses"
        data-testid="status-filter"
      />,
    )
    const trigger = screen.getByTestId('status-filter')
    expect(trigger).toHaveAttribute('role', 'combobox')
    expect(trigger).toHaveAttribute('aria-label', 'All statuses: Open')
  })

  it('shows the clearLabel without a selection and emits null from the clear row', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(
      <Select<Status> variant="pill" value="open" onChange={onChange} options={OPTIONS} clearLabel="All statuses" />,
    )
    await user.click(screen.getByRole('combobox'))
    await user.click(screen.getByRole('option', {name: 'All statuses'}))
    expect(onChange).toHaveBeenCalledWith(null)
  })

  it('emits the picked value and renders meta and disabled rows', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Select<Status> value={null} onChange={onChange} options={OPTIONS} />)
    await user.click(screen.getByRole('combobox'))
    expect(screen.getByRole('option', {name: /Blocked/})).toHaveAttribute('data-disabled')
    expect(screen.getByText('D')).toBeInTheDocument()
    await user.click(screen.getByRole('option', {name: /Done/}))
    expect(onChange).toHaveBeenCalledWith('done')
  })

  it('selects via keyboard', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Select<Status> value="open" onChange={onChange} options={OPTIONS} />)
    screen.getByRole('combobox').focus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    await user.keyboard('{ArrowDown}{Enter}')
    expect(onChange).toHaveBeenCalledWith('done')
  })

  it('composes the compound parts with a border-flush trigger icon sized by the trigger', async () => {
    const onValueChange = vi.fn()
    const {user, container} = renderWithUi(
      <Select.Root value={null} onValueChange={onValueChange}>
        <Select.Trigger variant="pill" size="md" leading={<Select.TriggerIcon tone="primary">F</Select.TriggerIcon>}>
          All folders
        </Select.Trigger>
        <Select.Content>
          <Select.GroupLabel>Folders</Select.GroupLabel>
          <Select.ClearItem>All folders</Select.ClearItem>
          <Select.Separator />
          <Select.Item value="docs">Documents</Select.Item>
        </Select.Content>
      </Select.Root>,
    )
    const icon = container.querySelector('[data-slot="select-trigger-icon"]')
    expect(icon).toHaveClass('size-7', 'state-soft', 'tint-primary')
    await user.click(screen.getByRole('combobox'))
    expect(screen.getByText('Folders')).toBeInTheDocument()
    await user.click(screen.getByRole('option', {name: 'Documents'}))
    expect(onValueChange).toHaveBeenCalledWith('docs')
  })

  it('names the icon trigger via its tooltip', () => {
    renderWithUi(
      <Select.Root value="a" onValueChange={() => {}}>
        <Select.IconTrigger tooltip="Switch workspace">W</Select.IconTrigger>
        <Select.Content>
          <Select.Item value="a">Alpha</Select.Item>
        </Select.Content>
      </Select.Root>,
    )
    expect(screen.getByRole('combobox', {name: 'Switch workspace'})).toBeInTheDocument()
  })

  it('clears inside the field with `onClear`, in place of the chevron, while a value is chosen', async () => {
    const onClear = vi.fn()
    const {user, rerender} = renderWithUi(<Select<Status> value="open" onChange={() => {}} options={OPTIONS} aria-label="Status" onClear={onClear} clearButtonLabel="Clear" />)
    const frame = screen.getByRole('combobox', {name: 'Status'}).closest<HTMLElement>('[data-slot="select-frame"]')!
    expect(screen.getByRole('combobox', {name: 'Status'})).toHaveClass('pr-9')
    await user.click(screen.getByRole('button', {name: 'Clear'}))
    expect(onClear).toHaveBeenCalledTimes(1)
    expect(frame).toContainElement(screen.getByRole('button', {name: 'Clear'}))
    rerender(<Select<Status> value={null} onChange={() => {}} options={OPTIONS} aria-label="Status" onClear={onClear} clearButtonLabel="Clear" />)
    expect(screen.queryByRole('button', {name: 'Clear'})).toBeNull()
  })
  it('names an empty pill after its placeholder, so axe finds no button without a name', async () => {
    const {container} = renderWithUi(
      <Select variant="pill" value={null} onChange={() => {}} options={[{value: 'high', label: 'High'}]} placeholder="Priority" />,
    )
    expect(screen.getByRole('combobox', {name: 'Priority'})).toBeInTheDocument()
    expect((await axeFindings(container)).map(finding => finding.id)).toEqual([])
  })
})
