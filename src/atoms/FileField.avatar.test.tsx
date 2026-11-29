// The round picture of a files field: no remove where the server cannot delete it, initials while there is no
// picture, and an address without an extension counted as an image where the field shows images.

import {describe, expect, it, vi} from 'vitest'
import {screen} from '@testing-library/react'
import {renderWithUi} from '../testing'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields} from '../lib/fields'
import {Form} from '../molecules/Form'
import {RecordField, RecordFieldScope} from '../molecules/RecordField'
import {FileField} from './FileField'

const PICTURE = {id: 'p1', name: 'portrait', url: 'https://images.example.test/u/42'}

describe('FileField avatar', () => {
  it('offers no remove with removable={false}, change stays', () => {
    renderWithUi(<FileField aria-label="Picture" preview="avatar" removable={false} upload={vi.fn()} value={[PICTURE]} onChange={() => {}} />)
    expect(screen.queryByRole('button', {name: 'Remove portrait'})).toBeNull()
    expect(screen.getByRole('button', {name: 'Change'})).toBeInTheDocument()
  })

  it('offers no remove in a list with removable={false}', () => {
    renderWithUi(<FileField aria-label="Files" removable={false} value={[{id: 'f1', name: 'plan.pdf'}]} onChange={() => {}} />)
    expect(screen.queryByRole('button', {name: 'Remove plan.pdf'})).toBeNull()
  })

  it('shows the initials of avatarName while there is no picture', () => {
    renderWithUi(<FileField aria-label="Picture" preview="avatar" avatarName="Mara Lindqvist" upload={vi.fn()} value={[]} onChange={() => {}} />)
    const avatar = document.querySelector('[data-slot="file-avatar"]')
    expect(avatar).toHaveAttribute('data-fallback', 'initials')
    expect(avatar?.querySelector('[data-initials]')).toHaveAttribute('data-initials', 'ML')
  })

  it('keeps the image icon without avatarName', () => {
    renderWithUi(<FileField aria-label="Picture" preview="avatar" upload={vi.fn()} value={[]} onChange={() => {}} />)
    expect(document.querySelector('[data-slot="file-avatar"]')).not.toHaveAttribute('data-fallback')
  })

  it('counts an address without an extension as the picture', () => {
    renderWithUi(<FileField aria-label="Picture" preview="avatar" avatarName="Mara Lindqvist" value={[PICTURE]} onChange={() => {}} />)
    expect(screen.getByRole('img', {name: 'portrait'})).toBeInTheDocument()
    expect(document.querySelector('[data-slot="file-avatar"]')).not.toHaveAttribute('data-fallback')
  })

  it('shows a thumbnail for such an address with preview="image", and none without preview', () => {
    const {unmount} = renderWithUi(<FileField aria-label="Photos" preview="image" value={[PICTURE]} onChange={() => {}} />)
    expect(document.querySelector('[data-slot="file-thumbnail"]')).toHaveAttribute('src', PICTURE.url)
    unmount()
    renderWithUi(<FileField aria-label="Photos" value={[{...PICTURE, type: 'application/pdf'}]} onChange={() => {}} />)
    expect(document.querySelector('[data-slot="file-thumbnail"]')).toBeNull()
  })

  it('never counts a file whose type is no image', () => {
    renderWithUi(<FileField aria-label="Photos" preview="image" value={[{...PICTURE, type: 'application/pdf'}]} onChange={() => {}} />)
    expect(document.querySelector('[data-slot="file-thumbnail"]')).toBeNull()
  })
})

describe('a files field with an avatar', () => {
  interface Profile {
    name: string
    picture: {id: string; name: string; url?: string}[]
  }

  function ProfileForm({record}: {record: Profile}) {
    const fields = defineFields<Profile>([
      {id: 'picture', label: 'Picture', type: 'files', preview: 'avatar', multiple: false, removable: false, upload: vi.fn(), avatarName: row => row?.name, editable: true},
    ])
    const form = useRecordForm<Profile, Profile>({fields, record, save: {mode: 'field', saveField: () => ({ok: true})}})
    return (
      <Form form={form}>
        <RecordFieldScope edits="placed">
          <RecordField name="picture" />
        </RecordFieldScope>
      </Form>
    )
  }

  it('takes removable and the name of the initials from the definition', () => {
    renderWithUi(<ProfileForm record={{name: 'Jonas Albers', picture: []}} />)
    expect(document.querySelector('[data-slot="file-avatar"] [data-initials]')).toHaveAttribute('data-initials', 'JA')
  })

  it('offers no remove for a picture of a field that is not removable', () => {
    renderWithUi(<ProfileForm record={{name: 'Jonas Albers', picture: [PICTURE]}} />)
    expect(screen.queryByRole('button', {name: 'Remove portrait'})).toBeNull()
  })
})
