import {describe, expect, it} from 'vitest'
import {render, screen} from '@testing-library/react'
import {INLINE_FIELD_COLUMNS} from '../internal/inline-field-frame'
import {DetailField} from './DetailField'

describe('DetailField', () => {
  it('renders label + value slot', () => {
    render(
      <DetailField label="Service">
        <span>Cloud Storage</span>
      </DetailField>,
    )
    expect(screen.getByText('Service')).toBeInTheDocument()
    expect(screen.getByText('Cloud Storage')).toBeInTheDocument()
  })

  it('stands in the label column of an inline record field and stacks in a narrow place', () => {
    const {container} = render(
      <DetailField label="Error">
        <span>x</span>
      </DetailField>,
    )
    const frame = container.firstElementChild as HTMLElement
    expect(frame).toHaveClass('@container')
    expect((frame.firstElementChild as HTMLElement).className).toBe(INLINE_FIELD_COLUMNS)
    expect(screen.getByText('Error')).toHaveClass('@min-[28rem]:min-h-field')
  })

  it('starts a value of several lines at the top by default and centres one with align="center"', () => {
    const {rerender} = render(
      <DetailField label="Error">
        <span>x</span>
      </DetailField>,
    )
    expect(screen.getByText('x').parentElement).toHaveClass('flex-col')
    rerender(
      <DetailField label="Status" align="center">
        <span>x</span>
      </DetailField>,
    )
    expect(screen.getByText('x').parentElement).toHaveClass('items-center')
  })
})
