import {RuleTester} from 'eslint'
import tseslint from 'typescript-eslint'
import {describe, it} from 'vitest'
import {plugin} from './index.mjs'

RuleTester.describe = describe
RuleTester.it = it

const tester = new RuleTester({
  languageOptions: {
    parser: tseslint.parser,
    ecmaVersion: 2022,
    sourceType: 'module',
    parserOptions: {ecmaFeatures: {jsx: true}},
  },
})

const tsx = (name, code) => ({name, code, filename: 'view.tsx'})
const raw = element => ({messageId: 'raw', data: {element}})

tester.run('no-badge-beside-chip-fields', plugin.rules['no-badge-beside-chip-fields'], {
  valid: [
    tsx(
      'the chip row alone',
      `import {RecordFields} from '@meimberg/ui'
export default () => <div><RecordFields fields={['context', 'kind', 'origin']} layout="chips" /></div>`,
    ),
    tsx(
      'a badge beside fields of another layout',
      `import {Badge, RecordFields} from '@meimberg/ui'
export default () => <div><Badge>Imported</Badge><RecordFields fields={fields} layout="grid" /></div>`,
    ),
    tsx(
      'a badge in another part of the dialog',
      `import {Badge, RecordFields} from '@meimberg/ui'
export default () => (
  <>
    <div><RecordFields fields={chips} layout="chips" /></div>
    <section><Badge>Draft</Badge></section>
  </>
)`,
    ),
    tsx(
      'an own badge of the app',
      `import {RecordFields} from '@meimberg/ui'
import {Badge} from '@/components/badge'
export default () => <div><RecordFields fields={chips} layout="chips" /><Badge>Raindrop</Badge></div>`,
    ),
  ],
  invalid: [
    {
      ...tsx(
        'the origin as a badge beside the chip row',
        `import {Badge, RecordFields} from '@meimberg/ui'
export default () => (
  <div className="flex gap-2">
    <RecordFields fields={['context', 'kind']} layout="chips" />
    <Badge variant="outline">Raindrop · AI check</Badge>
  </div>
)`,
      ),
      errors: [raw('Badge')],
    },
    {
      ...tsx(
        'chips before and after the row, in a fragment, with the layout as an expression',
        `import {Chip, RecordFields} from '@meimberg/ui'
export default () => (
  <>
    <Chip>Mission</Chip>
    <RecordFields fields={chips} layout={'chips'} />
    <Chip>Objective</Chip>
  </>
)`,
      ),
      errors: [raw('Chip'), raw('Chip')],
    },
    {
      ...tsx(
        'through a namespace import',
        `import * as UI from '@meimberg/ui'
export default () => <div><UI.RecordFields fields={chips} layout="chips" /><UI.Badge>Source</UI.Badge></div>`,
      ),
      errors: [raw('UI.Badge')],
    },
  ],
})
