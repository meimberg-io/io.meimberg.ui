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
const row = (element, component, prop, instead, entry) => ({messageId: 'row', data: {element, component, prop, instead, entry}})
const passive = (element, component, prop, instead) => ({messageId: 'passive', data: {element, component, prop, instead}})

tester.run('no-own-buttons-in-zones', plugin.rules['no-own-buttons-in-zones'], {
  valid: [
    tsx(
      'tile parts and row actions as data',
      `import {Badge, CollectionTiles, RecordField} from '@meimberg/ui'
export default () => (
  <CollectionTiles
    rowActions={signal => ({primary: {id: 'open', label: 'Open', run: () => open(signal)}, menu})}
    renderTile={signal => ({
      leading: <MediaIcon kind={signal.kind} />,
      title: signal.title,
      meta: <><span>{signal.source}</span><Badge>{signal.kind}</Badge></>,
      body: <RecordField name="rating" />,
    })}
  />
)`,
    ),
    tsx(
      'page actions as data',
      `import {Page} from '@meimberg/ui'
export default () => <Page title="Order" actions={[{id: 'edit', label: 'Edit', run: edit}]} />`,
    ),
    tsx(
      'dialog head: passive end, actions as data',
      `import {FormDialog, RecordValue} from '@meimberg/ui'
export default () => (
  <FormDialog open title="Task" headerEnd={<RecordValue name="area" />} headerActions={[{id: 'source', label: 'Open in source', href, external: true}]}>
    body
  </FormDialog>
)`,
    ),
    tsx(
      'buttons in the body of a page and a dialog',
      `import {Button, FormDialog, Page} from '@meimberg/ui'
export default () => (
  <Page title="Order">
    <Button onClick={save}>Save</Button>
    <FormDialog open title="Task"><Button>Inside the body</Button></FormDialog>
  </Page>
)`,
    ),
    tsx(
      'a renderer from another file is not followed',
      `import {CollectionList} from '@meimberg/ui'
import {renderTaskRow} from './rows'
export default () => <CollectionList renderRow={renderTaskRow} />`,
    ),
    tsx(
      'a component of another library with the same prop',
      `import {CollectionTiles} from '@/components/tiles'
export default () => <CollectionTiles renderTile={row => <button>{row.title}</button>} />`,
    ),
    tsx(
      'the name of a property is no element',
      `import {CollectionTiles} from '@meimberg/ui'
const button = <button />
export default () => <CollectionTiles renderTile={row => ({title: row.button, meta: row.meta})} />`,
    ),
  ],
  invalid: [
    {
      ...tsx(
        'an own menu in the head of a tile',
        `import {ActionMenu, CollectionTiles} from '@meimberg/ui'
export default () => (
  <CollectionTiles
    renderTile={signal => ({
      title: signal.title,
      meta: <><span>{signal.date}</span><ActionMenu actions={actions(signal)} /></>,
    })}
  />
)`,
      ),
      errors: [row('ActionMenu', 'CollectionTiles', 'renderTile', 'rowActions', 'tile')],
    },
    {
      ...tsx(
        'a button in the footer of a tile, through a helper of the file',
        `import {Button, CollectionTiles} from '@meimberg/ui'
function signalTile(signal) {
  return {title: signal.title, footer: <Button size="xs" onClick={() => archive(signal)}>Archive</Button>}
}
export default () => <CollectionTiles renderTile={signalTile} />`,
      ),
      errors: [row('Button', 'CollectionTiles', 'renderTile', 'rowActions', 'tile')],
    },
    {
      ...tsx(
        'a raw button in a row',
        `import {CollectionList, RowList} from '@meimberg/ui'
export const A = () => <CollectionList renderRow={task => <div>{task.title}<button onClick={() => done(task)}>Done</button></div>} />
export const B = () => <RowList rows={rows} renderRow={task => <span><button>x</button></span>} />`,
      ),
      errors: [row('button', 'CollectionList', 'renderRow', 'rowActions', 'row'), row('button', 'RowList', 'renderRow', 'rowActions', 'row')],
    },
    {
      ...tsx(
        'buttons in the passive parts of a page header',
        `import {Button, IconButton, ListPage, PageHeader} from '@meimberg/ui'
export const A = () => <ListPage title="Todo" collection={collection} content={content} leading={<Button>Sync</Button>} />
export const B = () => <PageHeader title="Todo" description={<span>3 open <IconButton aria-label="Refresh" /></span>} />`,
      ),
      errors: [passive('Button', 'ListPage', 'leading', 'actions'), passive('IconButton', 'PageHeader', 'description', 'actions')],
    },
    {
      ...tsx(
        'a control at the end of the dialog head, through a constant',
        `import {ActionButton, FormDialog} from '@meimberg/ui'
const end = <ActionButton action={openSource} />
export default () => <FormDialog open title="Task" headerEnd={end}>body</FormDialog>`,
      ),
      errors: [passive('ActionButton', 'FormDialog', 'headerEnd', 'headerActions')],
    },
    {
      ...tsx(
        'a button in the identifier of a detail panel, through a namespace import',
        `import * as UI from '@meimberg/ui'
export default () => <UI.DetailPanel title="Order" identifier={<UI.Button>Copy</UI.Button>} fields={fields} record={record} />`,
      ),
      errors: [passive('UI.Button', 'UI.DetailPanel', 'identifier', 'actions')],
    },
    {
      ...tsx(
        'a button in the label of a group and in the head of a section',
        `import {Button, CollectionList, SectionCardHeader} from '@meimberg/ui'
export const A = () => <CollectionList renderRow={row => ({title: row.title})} groupLabel={({label}) => <span>{label}<Button>Add</Button></span>} />
export const B = () => <SectionCardHeader title={<>Projects <button>All</button></>} />`,
      ),
      errors: [passive('Button', 'CollectionList', 'groupLabel', 'groupActions'), passive('button', 'SectionCardHeader', 'title', 'actions')],
    },
    {
      ...tsx(
        'buttons in the title of pages, dialogs, panels and sections',
        `import {Button, CollectionSection, DetailPanel, FormDialog, Page} from '@meimberg/ui'
export const A = () => <Page title={<>Orders <Button>Sync</Button></>} />
export const B = () => <FormDialog open title={<span>Task <button>Copy</button></span>}>body</FormDialog>
export const C = () => <DetailPanel title={<Button>Order</Button>} actions={[]} />
export const D = () => <CollectionSection title="Tasks" description={<Button>Add</Button>} collection={tasks} />`,
      ),
      errors: [
        passive('Button', 'Page', 'title', 'actions'),
        passive('button', 'FormDialog', 'title', 'headerActions'),
        passive('Button', 'DetailPanel', 'title', 'actions'),
        passive('Button', 'CollectionSection', 'description', 'actions'),
      ],
    },
    {
      ...tsx(
        'a button in the identifier of a record page and in the description of a form page',
        `import {Button, FormPage, RecordPage} from '@meimberg/ui'
export const A = () => <RecordPage title="Order" identifier={<>A-17 <Button>Copy</Button></>} sections={[]} />
export const B = () => <FormPage title="New order" description={<Button>Template</Button>} form={form} sections={[]} />`,
      ),
      errors: [passive('Button', 'RecordPage', 'identifier', 'actions'), passive('Button', 'FormPage', 'description', 'footerActions')],
    },
    {
      ...tsx(
        'library from a module named in sources',
        `import {CollectionTiles} from '../../index'
export default () => <CollectionTiles renderTile={row => ({title: row.title, body: <button>Open</button>})} />`,
      ),
      options: [{sources: ['^@meimberg/ui$', '^\\.{1,2}/']}],
      errors: [row('button', 'CollectionTiles', 'renderTile', 'rowActions', 'tile')],
    },
  ],
})
