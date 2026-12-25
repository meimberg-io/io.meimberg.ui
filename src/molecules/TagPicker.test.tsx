import {render, screen, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {describe, expect, it, vi} from 'vitest'
import type {FieldOption} from '../lib/fields'
import {TagPicker} from './TagPicker'

const GROUPS = [
  {id: 'topic', label: 'Topic'},
  {id: 'marker', label: 'Marker'},
]
const TAGS: FieldOption[] = [
  {value: 'shopping', label: 'Shopping', tint: 'olive', group: 'topic'},
  {value: 'research', label: 'Research', tint: 'olive', group: 'topic'},
  {value: 'critical', label: 'Mission Critical', tint: 'plum', group: 'marker'},
]

describe('TagPicker', () => {
  it('shows the tags of each group under its head, in order of their names, the chosen ones pressed', () => {
    render(<TagPicker options={TAGS} groups={GROUPS} value={['critical']} onToggle={() => {}} />)
    const groups = screen.getAllByRole('group')
    expect(groups.map(group => group.dataset.group)).toEqual(['topic', 'marker'])
    expect(within(groups[0]!).getAllByRole('button').map(button => button.textContent)).toEqual(['Research', 'Shopping'])
    expect(within(groups[1]!).getByRole('button', {name: 'Mission Critical'})).toHaveAttribute('aria-pressed', 'true')
  })

  it('shows the colour a tag brings from its data as a dot, chosen or not, and none without one', () => {
    const options: FieldOption[] = [{value: 'paid', label: 'Paid', color: '#33a02c'}, {value: 'open', label: 'Open', color: '#ff7f00'}, {value: 'plain', label: 'Plain'}]
    render(<TagPicker options={options} value={['open']} onToggle={() => {}} />)
    const dotOf = (name: string) => screen.getByRole('button', {name}).querySelector('[data-slot="option-dot"]')
    expect(dotOf('Paid')).toHaveStyle({backgroundColor: '#33a02c'})
    expect(dotOf('Open')).toHaveStyle({backgroundColor: '#ff7f00'})
    expect(dotOf('Plain')).toBeNull()
  })

  it('toggles a tag on a click and takes the first one found on Enter', async () => {
    const user = userEvent.setup()
    const onToggle = vi.fn()
    render(<TagPicker options={TAGS} groups={GROUPS} value={[]} onToggle={onToggle} />)
    await user.click(screen.getByRole('button', {name: 'Shopping'}))
    expect(onToggle).toHaveBeenLastCalledWith('shopping')
    await user.type(screen.getByRole('textbox'), 'res{Enter}')
    expect(onToggle).toHaveBeenLastCalledWith('research')
  })

  it('adds a tag of a new name to the group picked for it and chooses it', async () => {
    const user = userEvent.setup()
    const onToggle = vi.fn()
    const onCreate = vi.fn((label: string, group: string | undefined) => ({value: 'new', label, group}))
    render(<TagPicker options={TAGS} groups={GROUPS} value={[]} onToggle={onToggle} onCreate={onCreate} />)
    await user.type(screen.getByRole('textbox'), 'Garden')
    expect(screen.getByRole('radio', {name: 'Topic'})).toHaveAttribute('aria-checked', 'true')
    await user.click(screen.getByRole('radio', {name: 'Marker'}))
    await user.click(screen.getByRole('button', {name: 'Add “Garden”'}))
    expect(onCreate).toHaveBeenCalledWith('Garden', 'marker')
    expect(onToggle).toHaveBeenCalledWith('new')
  })
})
