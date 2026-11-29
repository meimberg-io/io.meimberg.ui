import {useState, type ComponentProps} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {screen, waitFor, within} from '@testing-library/react'
import {renderWithUi} from '../testing'
import {tagInput as tagInputDe} from '../i18n/de/tagInput'
import type {FieldOption} from '../lib/fields'
import {FormField} from '../molecules/FormField'
import {TagInput} from './TagInput'

const options: FieldOption[] = [
  {value: 'urgent', label: 'Urgent'},
  {value: 'billing', label: 'Billing'},
  {value: 'bug', label: 'Bug'},
]

function Controlled({initial = [], onChange, ...props}: Partial<ComponentProps<typeof TagInput>> & {initial?: string[]}) {
  const [value, setValue] = useState<string[]>(initial)
  return (
    <TagInput
      options={options}
      aria-label="Tags"
      {...props}
      value={value}
      onChange={next => {
        setValue(next)
        onChange?.(next)
      }}
    />
  )
}

describe('TagInput', () => {
  it('shows each value as a chip with a remove button named after it', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled initial={['urgent', 'bug']} onChange={onChange} />)
    expect(screen.getByText('Urgent')).toBeInTheDocument()
    await user.click(screen.getByRole('button', {name: 'Remove Bug'}))
    expect(onChange).toHaveBeenLastCalledWith(['urgent'])
  })

  it('suggests the options that are not chosen and match the text', async () => {
    const {user} = renderWithUi(<Controlled initial={['urgent']} />)
    const input = screen.getByRole('combobox', {name: 'Tags'})
    await user.click(input)
    const list = await screen.findByRole('listbox')
    expect(within(list).getAllByRole('option').map(option => option.textContent)).toEqual(['Billing', 'Bug'])
    await user.type(input, 'bu')
    expect(within(screen.getByRole('listbox')).getAllByRole('option').map(option => option.textContent)).toEqual(['Bug'])
    expect(input).toHaveAttribute('aria-expanded', 'true')
    expect(input).toHaveAttribute('aria-activedescendant', screen.getByRole('option', {name: 'Bug'}).id)
  })

  it('names the popover of the suggestions', async () => {
    const {user} = renderWithUi(<Controlled initial={[]} />)
    await user.click(screen.getByRole('combobox', {name: 'Tags'}))
    expect(within(await screen.findByRole('dialog', {name: 'Suggestions'})).getByRole('listbox')).toBeInTheDocument()
  })

  it('adds the active suggestion with Enter and moves through them with the arrow keys', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled onChange={onChange} />)
    const input = screen.getByRole('combobox', {name: 'Tags'})
    await user.type(input, 'b')
    await user.keyboard('{ArrowDown}{Enter}')
    expect(onChange).toHaveBeenLastCalledWith(['bug'])
    expect(input).toHaveValue('')
  })

  it('adds an option whose label is the typed text, whatever its case', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled onChange={onChange} />)
    await user.type(screen.getByRole('combobox', {name: 'Tags'}), 'URGENT{Escape}{Enter}')
    expect(onChange).toHaveBeenLastCalledWith(['urgent'])
  })

  it('creates a new value through onCreate and shows its label', async () => {
    const onCreate = vi.fn(async (label: string) => ({value: `new-${label.toLowerCase()}`, label}))
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled onCreate={onCreate} onChange={onChange} />)
    const input = screen.getByRole('combobox', {name: 'Tags'})
    await user.type(input, 'Customer')
    expect(screen.getByRole('option', {name: 'Create "Customer"'})).toBeInTheDocument()
    await user.keyboard('{Enter}')
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(['new-customer']))
    expect(onCreate).toHaveBeenCalledWith('Customer')
    expect(screen.getByText('Customer')).toBeInTheDocument()
    expect(input).toHaveFocus()
  })

  it('offers no create entry without onCreate and says there is nothing to suggest', async () => {
    const {user} = renderWithUi(<Controlled />)
    await user.type(screen.getByRole('combobox', {name: 'Tags'}), 'xyz')
    expect(screen.queryByRole('option')).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('No suggestions')
  })

  it('says so at the input when creating fails, keeps the text and clears the message on the next keystroke', async () => {
    const onCreate = vi.fn(async () => {
      throw new Error('nope')
    })
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled onCreate={onCreate} onChange={onChange} />)
    const input = screen.getByRole('combobox', {name: 'Tags'})
    await user.type(input, 'Lost{Enter}')
    const message = await screen.findByRole('alert')
    expect(message).toHaveTextContent('Could not create "Lost".')
    expect(input).toHaveAttribute('aria-describedby', message.id)
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(onChange).not.toHaveBeenCalled()
    expect(input).toHaveValue('Lost')
    await user.type(input, 'x')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(input).not.toHaveAttribute('aria-invalid')
    expect(input).toHaveValue('Lostx')
  })

  it('treats null from onCreate as a failure', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled onCreate={async () => null} onChange={onChange} aria-describedby="hint" />)
    const input = screen.getByRole('combobox', {name: 'Tags'})
    await user.type(input, 'Taken{Enter}')
    const message = await screen.findByRole('alert')
    expect(message).toHaveTextContent('Could not create "Taken".')
    expect(input).toHaveAttribute('aria-describedby', `hint ${message.id}`)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('removes the last tag with Backspace in an empty input', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled initial={['urgent', 'bug']} onChange={onChange} />)
    await user.click(screen.getByRole('combobox', {name: 'Tags'}))
    await user.keyboard('{Backspace}')
    expect(onChange).toHaveBeenLastCalledWith(['urgent'])
  })

  it('closes the list with Escape without losing the text', async () => {
    const {user} = renderWithUi(<Controlled />)
    const input = screen.getByRole('combobox', {name: 'Tags'})
    await user.type(input, 'b')
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(input).toHaveAttribute('aria-expanded', 'false')
    expect(input).toHaveValue('b')
  })

  it('adds a suggestion on click and keeps the focus in the input', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled onChange={onChange} />)
    const input = screen.getByRole('combobox', {name: 'Tags'})
    await user.click(input)
    await user.click(screen.getByRole('option', {name: 'Billing'}))
    expect(onChange).toHaveBeenLastCalledWith(['billing'])
    expect(input).toHaveFocus()
  })

  it('takes its name from the surrounding FormField', () => {
    renderWithUi(
      <FormField label="Labels">
        <TagInput value={[]} onChange={() => {}} options={options} />
      </FormField>,
    )
    expect(screen.getByRole('combobox', {name: 'Labels'})).toBeInTheDocument()
  })

  it('is disabled with its chips', () => {
    renderWithUi(<Controlled initial={['urgent']} disabled />)
    expect(screen.getByRole('combobox', {name: 'Tags'})).toBeDisabled()
    expect(screen.getByRole('combobox', {name: 'Tags'})).not.toHaveAttribute('placeholder')
  })

  it('marks the input invalid', () => {
    renderWithUi(<Controlled invalid />)
    expect(screen.getByRole('combobox', {name: 'Tags'})).toHaveAttribute('aria-invalid', 'true')
  })

  it('reads its labels from the app-wide messages', async () => {
    const {user} = renderWithUi(<Controlled onCreate={async () => null} />, {messages: {tagInput: tagInputDe}})
    const input = screen.getByRole('combobox', {name: 'Tags'})
    expect(input).toHaveAttribute('placeholder', 'Schlagwort hinzufügen…')
    await user.type(input, 'Neu')
    expect(screen.getByRole('option', {name: '„Neu“ anlegen'})).toBeInTheDocument()
    await user.keyboard('{Enter}')
    expect(await screen.findByRole('alert')).toHaveTextContent('„Neu“ konnte nicht angelegt werden.')
  })
})
