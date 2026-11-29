import type {Meta, StoryObj} from '@storybook/react-vite'
import {Grid} from './Grid'
import {Stack} from './Stack'
import {Surface} from './Surface'

const meta: Meta<typeof Grid> = {
  title: '01 Particles/Grid',
  component: Grid,
  args: {columns: 3, gap: 'md'},
  argTypes: {
    columns: {control: 'inline-radio', options: [1, 2, 3, 4, 5, 6, 12]},
    gap: {
      control: 'select',
      options: ['none', 'xs', 'sm', 'md', 'lg', 'xl', 'density', 'section'],
    },
  },
}

export default meta
type Story = StoryObj<typeof Grid>

const cells = (count: number) =>
  Array.from({length: count}, (_, index) => (
    <Surface key={index} level={2} bordered padding="sm">
      Cell {index + 1}
    </Surface>
  ))

export const Default: Story = {
  render: (args) => <Grid {...args}>{cells(6)}</Grid>,
}

export const Columns: Story = {
  render: () => (
    <Stack gap="lg">
      {([1, 2, 3, 4, 5, 6, 12] as const).map((columns) => (
        <Grid key={columns} columns={columns} gap="xs">
          {cells(columns)}
        </Grid>
      ))}
    </Stack>
  ),
}

/** A column count per breakpoint: two columns on a phone, three from `md`, four from `lg`. */
export const ResponsiveColumns: Story = {
  render: () => <Grid columns={{base: 2, md: 3, lg: 4}}>{cells(8)}</Grid>,
}

/** Up to six columns: five key figures in a row from `xl`, two on a phone and three from `md`. */
export const FiveAndSixColumns: Story = {
  name: 'Five and six columns',
  render: () => (
    <div className="flex flex-col gap-4">
      <Grid columns={{base: 2, md: 3, xl: 5}}>{cells(5)}</Grid>
      <Grid columns={{base: 2, md: 3, xl: 6}}>{cells(6)}</Grid>
    </div>
  ),
}

export const MinItemWidth: Story = {
  render: () => <Grid minItemWidth="10rem">{cells(7)}</Grid>,
}

/** `auto-fit` collapses the empty tracks: five items share a row that has room for more. */
export const MinItemWidthAutoFit: Story = {
  name: 'Min item width, auto-fit',
  render: () => (
    <div className="flex flex-col gap-4">
      <Grid minItemWidth="8rem">{cells(5)}</Grid>
      <Grid minItemWidth="8rem" fill="auto-fit">
        {cells(5)}
      </Grid>
    </div>
  ),
}

export const Gaps: Story = {
  render: () => (
    <Stack gap="lg">
      {(['none', 'xs', 'sm', 'md', 'lg', 'xl', 'density', 'section'] as const).map((gap) => (
        <Grid key={gap} columns={3} gap={gap}>
          {cells(3)}
        </Grid>
      ))}
    </Stack>
  ),
}
