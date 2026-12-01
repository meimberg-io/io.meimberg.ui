import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState} from 'react'
import {CONTEXT_TINTS, type ContextTint} from '../lib/visual-language'
import {Tag, TagAddButton} from './Tag'

const meta: Meta<typeof Tag> = {
  title: '04 Atoms/Tag',
  component: Tag,
  parameters: {
    docs: {
      description: {
        component:
          'The keyword. The only fully round element of the system: 20 px high, no border, a soft fill in the tint of its ' +
          'vocabulary, neutral without one. The values of a field with `input: "tags"` are tags in every cell, row, record and filter.',
      },
    },
  },
  args: {label: 'invoice'},
  argTypes: {tint: {control: 'select', options: [undefined, ...CONTEXT_TINTS]}},
}
export default meta

type Story = StoryObj<typeof Tag>

export const Neutral: Story = {}

export const Tinted: Story = {args: {tint: 'teal'}}

/** Every tint of the vocabulary, as in a field whose options carry a `tint`. */
export const AllTints: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-1.5">
      {CONTEXT_TINTS.map(tint => (
        <Tag key={tint} label={tint} tint={tint} />
      ))}
    </div>
  ),
}

export const Removable: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-1.5">
      <Tag label="invoice" tint="sky" onRemove={() => {}} />
      <Tag label="offer" onRemove={() => {}} />
      <Tag label="locked" tint="plum" onRemove={() => {}} disabled />
    </div>
  ),
}

/** The empty place of a row of tags is dashed; the row grows by one tag per click. */
export const WithAddButton: Story = {
  render: () => {
    const Demo = () => {
      const [tags, setTags] = useState<Array<{label: string; tint: ContextTint}>>([{label: 'invoice', tint: 'sky'}, {label: 'offer', tint: 'sand'}])
      return (
        <div className="flex flex-wrap items-center gap-1.5">
          {tags.map(tag => (
            <Tag key={tag.label} {...tag} onRemove={() => setTags(current => current.filter(entry => entry !== tag))} />
          ))}
          <TagAddButton onClick={() => setTags(current => [...current, {label: `tag ${current.length + 1}`, tint: 'olive'}])} />
        </div>
      )
    }
    return <Demo />
  },
}

/** A long label truncates inside the width of its place. */
export const Truncated: Story = {
  render: () => (
    <div className="w-32">
      <Tag label="a very long keyword that does not fit" tint="indigo" />
    </div>
  ),
}
