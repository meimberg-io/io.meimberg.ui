// The order record in the frame of the invented application. It saves
// explicitly: the save bar appears with the first change, Cmd+S or Ctrl+S
// saves, J and K page through the order list, Escape goes back to it.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {expect, fireEvent, waitFor, within} from 'storybook/test'
import {Auftrag} from './Auftrag'
import {orderWithFaultyPositions} from './data'

const meta: Meta<typeof Auftrag> = {
  title: '08 Beispiele/Auftrag',
  component: Auftrag,
  parameters: {layout: 'fullscreen'},
}
export default meta

type Story = StoryObj<typeof meta>

// AU-2609 as stored: key figures, order data, customer, contract, four positions with their sum, the history.
export const Default: Story = {}

// Three positions the form refuses; saving names each of them by its row in the overview and below the table.
export const FaultyPositions: Story = {
  args: {record: orderWithFaultyPositions},
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement)
    const positions = await canvas.findByRole('region', {name: 'Positionen'})
    fireEvent.keyDown(window, {key: 's', metaKey: true})
    const summary = await canvas.findByRole('alert', {}, {timeout: 3000})
    await expect(within(summary).getByRole('button', {name: /Umsetzung Händlerbereich und Bestellstrecke · Menge/})).toBeInTheDocument()
    await expect(within(summary).getByRole('button', {name: /Position 4 · Leistung/})).toBeInTheDocument()
    // The form moves the focus to the first faulty position: to its cell in the table, to the positions as cards.
    const shown = within(positions).queryByRole('grid', {name: 'Positionen'}) ?? positions
    await waitFor(() => expect(shown.contains(document.activeElement)).toBe(true))
    // The picture shows the positions in the middle.
    shown.scrollIntoView({block: 'center'})
  },
}

// Below `lg` every section takes the full width; the key figures stand two by two and the positions as cards.
export const Narrow: Story = {
  globals: {viewport: {value: 'mobile1', isRotated: false}},
}
