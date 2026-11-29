import {RuleTester} from 'eslint'
import {describe, it} from 'vitest'
import {plugin} from './index.mjs'

RuleTester.describe = describe
RuleTester.it = it

const tester = new RuleTester({
  languageOptions: {ecmaVersion: 2022, sourceType: 'module', parserOptions: {ecmaFeatures: {jsx: true}}},
})

const bare = component => ({messageId: 'bare', data: {component}})

tester.run('collection-needs-list', plugin.rules['collection-needs-list'], {
  valid: [
    // The list with detail is the collection as well, a page in its detail included.
    `import {CollectionTable, ListDetailPage, Page} from '@meimberg/ui'
const content = {table: <CollectionTable />}
export const Loading = () => <Page title="Orders" />
export default () => <ListDetailPage title="Orders" collection={collection} content={content} detail={detail} />`,
    // A collection inside a page: the section carries it.
    `import {CollectionSection, CollectionTable, Page} from '@meimberg/ui'
export default () => (
  <Page title="Order">
    <Summary />
    <CollectionSection title="Positions" collection={positions} toolbar>
      <CollectionTable />
    </CollectionSection>
  </Page>
)`,
    `import {CollectionList, CollectionSection, CollectionTiles, DataTable, Page, RowList} from '@meimberg/ui'
export default () => (
  <Page title="Order">
    <CollectionSection title="A" collection={a}><div><CollectionList renderRow={row} /></div></CollectionSection>
    <CollectionSection title="B" collection={b}>{wide ? <CollectionTiles renderTile={tile} /> : <DataTable rows={rows} fields={fields} />}</CollectionSection>
    <CollectionSection title="C" collection={c}><RowList rows={rows} renderRow={row} /></CollectionSection>
  </Page>
)`,
    // The list page is the collection.
    `import {CollectionTable, ListPage} from '@meimberg/ui'
export default () => <ListPage title="Orders" collection={collection} content={{table: <CollectionTable />}} />`,
    // A file with a list page: its content may stand beside a page of the same file.
    `import {CollectionTable, ListPage, Page} from '@meimberg/ui'
const content = {table: <CollectionTable />}
export const Loading = () => <Page title="Orders" />
export default () => <ListPage title="Orders" collection={collection} content={content} />`,
    // A part without a page in the file.
    `import {DataTable} from '@meimberg/ui'
export const PositionsTable = ({rows}) => <DataTable rows={rows} fields={fields} />`,
    // Components of the same name from elsewhere.
    `import {Page} from '@meimberg/ui'
import {DataTable} from '@/components/DataTable'
export default () => <Page title="x"><DataTable rows={rows} /></Page>`,
    `import {Page} from '@/components/Page'
import {DataTable} from '@meimberg/ui'
export default () => <Page title="x"><DataTable rows={rows} fields={fields} /></Page>`,
    // Pulse, mails: a page whose rows are a part of the app.
    `import {Page} from '@meimberg/ui'
export default () => <Page title="Mails"><Filters /><MailRows items={items} /></Page>`,
  ],
  invalid: [
    {
      code: `import {DataTable, Page} from '@meimberg/ui'
export default () => (
  <Page title="Buckets">
    <DataTable rows={rows} fields={fields} />
  </Page>
)`,
      errors: [bare('DataTable')],
    },
    {
      code: `import {CollectionList, CollectionTable, CollectionTiles, Page, RowList} from '@meimberg/ui'
export default () => (
  <Page title="x">
    <CollectionTable />
    <CollectionList renderRow={row} />
    <CollectionTiles renderTile={tile} />
    <RowList rows={rows} renderRow={row} />
  </Page>
)`,
      errors: [bare('CollectionTable'), bare('CollectionList'), bare('CollectionTiles'), bare('RowList')],
    },
    // Pulse, routing jobs: a table in a settings page, behind the empty state.
    {
      code: `import {DataTable, EmptyState, Page} from '@meimberg/ui'
export function JobsView({jobs}) {
  return (
    <Page title="Jobs" contained={false}>
      {jobs.length === 0 ? (
        <EmptyState title="No jobs" />
      ) : (
        <DataTable columns={columns} rows={jobs} getRowKey={job => job.id} />
      )}
    </Page>
  )
}`,
      errors: [bare('DataTable')],
    },
    // A filter line of the app above a row list.
    {
      code: `import {Page, RowList, Select} from '@meimberg/ui'
export function BucketsView({buckets}) {
  return (
    <Page title="Buckets">
      <div className="flex gap-2">
        <Select value={kind} onChange={setKind} options={kinds} />
      </div>
      <RowList rows={buckets} renderRow={row} />
    </Page>
  )
}`,
      errors: [bare('RowList')],
    },
    // The table in a part of the same file, beside the page.
    {
      code: `import {DataTable as Table, Page} from '@meimberg/ui'
function Rows({rows}) {
  return <Table rows={rows} fields={fields} />
}
export default () => <Page title="x"><Rows rows={rows} /></Page>`,
      errors: [bare('Table')],
    },
    // One table inside a section, one outside; a namespace import.
    {
      code: `import * as UI from '@meimberg/ui'
export default () => (
  <UI.Page title="x">
    <UI.CollectionSection title="A" collection={a}><UI.CollectionTable /></UI.CollectionSection>
    <UI.CollectionTable />
  </UI.Page>
)`,
      errors: [bare('UI.CollectionTable')],
    },
    // A section of the same name from elsewhere does not carry the collection.
    {
      code: `import {DataTable, Page} from '@meimberg/ui'
import {CollectionSection} from './CollectionSection'
export default () => <Page title="x"><CollectionSection><DataTable rows={rows} fields={fields} /></CollectionSection></Page>`,
      errors: [bare('DataTable')],
    },
    // A list with detail in another file does not carry the table of this page.
    {
      code: `import {CollectionTable, Page} from '@meimberg/ui'
import {ListDetailPage} from './elsewhere'
export default () => (
  <Page title="x">
    <CollectionTable />
    <ListDetailPage />
  </Page>
)`,
      errors: [bare('CollectionTable')],
    },
  ],
})
