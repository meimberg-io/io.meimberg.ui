import {describe, expect, it} from 'vitest'
import {render, screen} from '@testing-library/react'
import {AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogTitle} from './alert-dialog'

describe('AlertDialogContent', () => {
  it('opens in place with a fade and a zoom, like every other dialog, not sliding in from a corner', () => {
    render(
      <AlertDialog open>
        <AlertDialogContent>
          <AlertDialogTitle>Title</AlertDialogTitle>
          <AlertDialogDescription>Description</AlertDialogDescription>
        </AlertDialogContent>
      </AlertDialog>,
    )
    const content = screen.getByRole('alertdialog')
    expect(content.className).toContain('zoom-in-95')
    expect(content.className).not.toMatch(/slide-(in|out)/)
  })
})
