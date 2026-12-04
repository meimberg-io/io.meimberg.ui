import {describe, expect, it} from 'vitest'
import {screen} from '@testing-library/react'
import {renderWithUi} from '../testing'
import {defineFields} from '../lib/fields'
import {FieldInput} from './FieldInput'

type Row = Record<string, unknown>

const [due, plain] = defineFields<Row>([
  {id: 'due', label: 'Due', type: 'date', role: 'due'},
  {id: 'plain', label: 'Plain', type: 'date'},
])

const today = new Date(2026, 4, 20)

function trigger(name: RegExp) {
  return screen.getByRole('button', {name})
}

describe('FieldInput of a due date', () => {
  it('colours the field and names the distance when the day is today', () => {
    renderWithUi(<FieldInput field={due} aria-label="Due" value="2026-05-20" today={today} onChange={() => {}} />)
    const button = trigger(/^Due/)
    expect(button).toHaveAttribute('data-due', 'true')
    expect(button).toHaveTextContent('today')
  })

  it('colours a late day and says how late it is', () => {
    renderWithUi(<FieldInput field={due} aria-label="Due" value="2026-05-17" today={today} onChange={() => {}} />)
    const button = trigger(/^Due/)
    expect(button).toHaveAttribute('data-due', 'true')
    expect(button).toHaveTextContent('3 days ago')
  })

  it('leaves a later day plain', () => {
    renderWithUi(<FieldInput field={due} aria-label="Due" value="2026-05-27" today={today} onChange={() => {}} />)
    expect(trigger(/^Due/)).not.toHaveAttribute('data-due')
  })

  it('leaves a date without the due role plain', () => {
    renderWithUi(<FieldInput field={plain} aria-label="Plain" value="2026-05-17" today={today} onChange={() => {}} />)
    expect(trigger(/^Plain/)).not.toHaveAttribute('data-due')
  })
})
