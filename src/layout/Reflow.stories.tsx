import {useState} from 'react'
import type {Meta, StoryObj} from '@storybook/react-vite'
import {Button} from '../atoms/Button'
import {Chip} from '../atoms/Chip'
import {AutoHeight, Collapse, Reflow, ReflowItem} from './Reflow'
import {Stack} from './Stack'

const meta: Meta<typeof Reflow> = {
  title: '02 Layout/Reflow',
  component: Reflow,
}

export default meta
type Story = StoryObj<typeof Reflow>

const ALL = ['Bezahlt', 'Gesundheit', 'Strom', 'Steuer', 'Versicherung', 'Wichtig', 'Wohnen', 'Schule', 'Auto', 'Garantie']

function Demo() {
  const [shown, setShown] = useState(ALL)
  const thin = () => setShown(current => current.filter((_, index) => index % 2 === 0 || current.length < 6))
  return (
    <Stack gap="md" className="w-80">
      <Stack direction="horizontal" gap="sm">
        <Button size="sm" variant="outline" onClick={thin}>
          Weniger
        </Button>
        <Button size="sm" variant="outline" onClick={() => setShown(ALL)}>
          Alle
        </Button>
      </Stack>
      <AutoHeight>
        <Reflow className="flex flex-wrap gap-1.5">
          {shown.map(label => (
            <ReflowItem key={label} as="span">
              <Chip>{label}</Chip>
            </ReflowItem>
          ))}
        </Reflow>
      </AutoHeight>
      <p className="caption text-muted-foreground">Was hier steht, rückt mit der Höhe darüber mit.</p>
    </Stack>
  )
}

export const Default: Story = {
  render: () => <Demo />,
}

function CollapseDemo() {
  const [open, setOpen] = useState(true)
  return (
    <Stack gap="sm" className="w-80">
      <Button size="sm" variant="outline" onClick={() => setOpen(current => !current)}>
        {open ? 'Zuklappen' : 'Aufklappen'}
      </Button>
      <Collapse open={open}>
        <ul className="body flex flex-col gap-1 pl-4">
          <li>Anleitungen</li>
          <li>Bußgelder</li>
          <li>Drohne</li>
        </ul>
      </Collapse>
      <p className="caption text-muted-foreground">Was darunter steht, rückt mit.</p>
    </Stack>
  )
}

export const Collapsing: Story = {
  render: () => <CollapseDemo />,
}
