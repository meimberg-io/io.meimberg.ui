import {RuleTester} from 'eslint'
import {describe, it} from 'vitest'
import {plugin} from './index.mjs'

RuleTester.describe = describe
RuleTester.it = it

const tester = new RuleTester({
  languageOptions: {ecmaVersion: 2022, sourceType: 'module', parserOptions: {ecmaFeatures: {jsx: true}}},
})

const handler = (element, props) => ({messageId: 'handler', data: {element, props}})

tester.run('intro-is-passive', plugin.rules['intro-is-passive'], {
  valid: [
    // A passive intro of the list with detail.
    `import {KpiTile, ListDetailPage} from '@meimberg/ui'
export default () => <ListDetailPage title="Inbox" detail={detail} intro={<KpiTile label="Open" value={open} filter={{field: 'status', value: 'open'}} />} />`,
    // Tiles that show, and a tile that filters through its binding.
    `import {KpiTile, ListPage} from '@meimberg/ui'
export default () => (
  <ListPage
    title="Orders"
    collection={collection}
    content={content}
    intro={
      <>
        <KpiTile label="Total" value={stats.total} />
        <KpiTile label="Open" value={stats.open} filter={{field: 'status', value: 'open'}} />
      </>
    }
  />
)`,
    // Pulse, missions: tiles that mark a state and have no handler.
    `import {KpiTile, ListPage} from '@meimberg/ui'
export default () => (
  <ListPage
    title="Missions"
    intro={
      <div className="grid">
        <KpiTile label="Total" value={stats.total} sparklineValues={sparks.total} />
        <KpiTile label="Active" value={active} tone="success" variant="emphasis" />
      </div>
    }
  />
)`,
    // A part without props, and handlers passed as a spread.
    `import {ListPage} from '@meimberg/ui'
export default () => <ListPage title="x" intro={<><TodoIntro /><Tabs {...handlers} /></>} />`,
    // Handlers outside the intro.
    `import {Button, ListPage} from '@meimberg/ui'
export default () => (
  <ListPage title="x" collection={collection} content={content} actions={<Button onClick={create}>New</Button>} onRowOpen={open} intro={<Summary />}>
    <Board onDrop={drop} />
  </ListPage>
)`,
    // An intro of a component from elsewhere.
    `import {ListPage} from '@/components/ListPage'
export default () => <ListPage intro={<Tabs onChange={setTab} />} />`,
    `import {Page} from '@meimberg/ui'
export default () => <Page title="x"><Hero intro={<Tabs onChange={setTab} />} /></Page>`,
    // Props that only start with the letters "on".
    `import {ListPage} from '@meimberg/ui'
export default () => <ListPage title="x" intro={<Tile once online={online} on={on} />} />`,
    // A variable that holds passive content.
    `import {KpiTile, ListPage} from '@meimberg/ui'
export function View() {
  const tiles = <KpiTile label="Open" value={open} filter={{field: 'status', value: 'open'}} />
  const handlers = <Button onClick={create} />
  return <ListPage title="x" intro={tiles} actions={handlers} />
}`,
    // The name of a variable in a prop value is not rendered content.
    `import {ListPage} from '@meimberg/ui'
export function View() {
  const button = <button onClick={create} />
  return <ListPage title="x" intro={<Tile label={label} value={count} data={button} />} />
}`,
  ],
  invalid: [
    // Pulse, todo: context tiles, shortcut tabs and a grouping switch with state of their own.
    {
      code: `import {Chip, ListPage} from '@meimberg/ui'
export function TodoView() {
  return (
    <ListPage
      title="Todo"
      intro={
        <>
          {missionFilter && (
            <div className="mb-4">
              <Chip prefix="Mission:" onRemove={() => router.push('/todo')}>{missionFilter.name}</Chip>
            </div>
          )}
          <ContextCardsStrip contextCounts={counts} activeContext={prefs.contextId} onChange={id => updatePrefs({contextId: id})} />
          <div className="flex">
            <ShortcutTabs active={activeShortcut} counts={shortcutCounts} onChange={handleShortcutClick} />
            <GroupingToolbar value={prefs.grouping} onChange={grouping => updatePrefs({grouping})} />
            <span className="caption">{visible.length} hits</span>
          </div>
        </>
      }
    />
  )
}`,
      errors: [
        handler('Chip', '`onRemove`'),
        handler('ContextCardsStrip', '`onChange`'),
        handler('ShortcutTabs', '`onChange`'),
        handler('GroupingToolbar', '`onChange`'),
      ],
    },
    // Pulse, inbox: tiles that filter by a handler, behind a condition.
    {
      code: `import {ListPage} from '@meimberg/ui'
export function InboxView() {
  return (
    <ListPage
      title="Inbox"
      intro={hasItems ? (
        <>
          <InboxStatsBar types={mediaTypes} selectedTypeId={filters.mediaTypeId} onSelect={typeId => setFilter('mediaTypeId', typeId)} />
          <div>
            <InboxGroupingToolbar value={grouping} onChange={setGrouping} />
          </div>
        </>
      ) : undefined}
    />
  )
}`,
      errors: [handler('InboxStatsBar', '`onSelect`'), handler('InboxGroupingToolbar', '`onChange`')],
    },
    // A KpiTile with a handler, with or without a binding.
    {
      code: `import {KpiTile, ListPage} from '@meimberg/ui'
export default () => (
  <ListPage
    title="Missions"
    intro={
      <div className="grid">
        <KpiTile label="Active" value={active} onClick={() => setStatus('active')} />
        <KpiTile label="Done" value={done} filter={{field: 'status', value: 'done'}} onClick={track} />
      </div>
    }
  />
)`,
      errors: [handler('KpiTile', '`onClick`'), handler('KpiTile', '`onClick`')],
    },
    // Plain elements, several handlers, content rendered in a loop.
    {
      code: `import {ListPage as List} from '@meimberg/ui'
export default () => (
  <List
    title="x"
    intro={
      <ul>
        {tabs.map(tab => (
          <li key={tab.id}>
            <button type="button" onClick={() => select(tab.id)} onKeyDown={onKey}>{tab.label}</button>
          </li>
        ))}
      </ul>
    }
  />
)`,
      errors: [handler('button', '`onClick`, `onKeyDown`')],
    },
    // The intro as an element without braces, and through a namespace import.
    {
      code: `import * as UI from '@meimberg/ui'
export default () => <UI.ListPage title="x" intro=<Tabs onChange={setTab} /> />`,
      errors: [handler('Tabs', '`onChange`')],
    },
    // A variable of the file that holds the content.
    {
      code: `import {ListPage} from '@meimberg/ui'
export function View() {
  const tabs = <Tabs value={tab} onValueChange={setTab} />
  const intro = (
    <>
      {tabs}
      <Summary />
    </>
  )
  return <ListPage title="x" intro={intro} />
}`,
      errors: [handler('Tabs', '`onValueChange`')],
    },
    {
      code: `import {ListPage} from '@meimberg/ui'
export function View() {
  let intro = null
  if (ready) intro = <Tabs onChange={setTab} />
  const fallback = [<Switch key="a" onToggle={toggle} />]
  return <ListPage title="x" intro={ready ? intro : fallback} />
}`,
      errors: [handler('Tabs', '`onChange`'), handler('Switch', '`onToggle`')],
    },
    {
      code: `import {ListPage} from '@meimberg/ui'
export function View() {
  const tabs = useMemo(() => <Tabs onChange={setTab} />, [])
  return <ListPage title="x" intro={hasItems && tabs} />
}`,
      errors: [handler('Tabs', '`onChange`')],
    },
    // An element in a prop of an intro element.
    {
      code: `import {ListPage} from '@meimberg/ui'
export default () => <ListPage title="x" intro={<Summary action={<Button onClick={reset}>Reset</Button>} />} />`,
      errors: [handler('Button', '`onClick`')],
    },
    // The intro of the list with detail is passive as well.
    {
      code: `import {ListDetailPage} from '@meimberg/ui'
export default () => <ListDetailPage title="Inbox" detail={detail} intro={<Tabs value={tab} onChange={setTab} />} />`,
      errors: [handler('Tabs', '`onChange`')],
    },
  ],
})
