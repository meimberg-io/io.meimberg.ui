// @meimberg/ui/eslint — DS usage rules for consuming apps.
//
// Plain ESM, no build step, no npm dependency. The import and syntax rules are
// ESLint core rules (`no-restricted-imports`, `no-restricted-syntax`); the rules
// that need more logic live in the exported `plugin`, which `recommended`
// registers under the name `meimberg` (`meimberg/<rule>`).
//
// ESLint flat config does not merge rule options: a later config object that
// sets `no-restricted-imports` / `no-restricted-syntax` for the same files
// replaces the earlier setting. Apps with their own restrictions therefore
// spread the building blocks into every block that sets these rules:
//
//   'no-restricted-imports': ['error', {
//     paths: [...restrictedImportPaths, ...appPaths],
//     patterns: [...restrictedImportPatterns, ...appPatterns],
//   }],
//   'no-restricted-syntax': ['error', ...restrictedSyntax, ...appSelectors],
//
// Apps without own restrictions use `recommended`. Escape hatch for a real
// exception: an inline disable with a reason, e.g.
//   // eslint-disable-next-line no-restricted-syntax -- native file input, no DS equivalent

/** Entries for `no-restricted-imports` → `paths`. */
export const restrictedImportPaths = [
  {
    name: 'lucide-react',
    message:
      'Import icons from `@meimberg/ui/icons` (Lucide re-export plus semantic aliases) and render them via `<Icon icon={X} size="…" />` from `@meimberg/ui`.',
  },
  {
    name: '@radix-ui/react-dialog',
    message:
      'Use `<FormDialog>` from `@meimberg/ui` for forms, or the primitives from `@meimberg/ui/ui/dialog` / `@meimberg/ui/ui/alert-dialog`.',
  },
  {
    name: '@meimberg/ui/ui/avatar',
    message:
      '`@meimberg/ui/ui/avatar` is a vendor primitive. Use `<Avatar>` from `@meimberg/ui` (size/shape/tone instead of className).',
  },
  {
    name: '@meimberg/ui/ui/calendar',
    message:
      '`@meimberg/ui/ui/calendar` is a vendor primitive. Use `<DatePicker>` from `@meimberg/ui`.',
  },
  {
    name: 'react-day-picker',
    message: 'Use `<DatePicker>` from `@meimberg/ui` instead of react-day-picker.',
  },
  {
    name: '@meimberg/ui/ui/sonner',
    message:
      'Import `Toaster` and `toast` from `@meimberg/ui` (root barrel), not from the vendor primitive.',
  },
]

/** Entries for `no-restricted-imports` → `patterns`. */
export const restrictedImportPatterns = [
  {
    // Path-based imports of a `KpiTile` module (relative or absolute); the
    // barrel import `@meimberg/ui` does not match.
    group: ['**/KpiTile'],
    message: 'Import `KpiTile` from `@meimberg/ui` (root barrel). App-local variants are not allowed.',
  },
  {
    // `@radix-ui/react-dialog` has its own, more specific path entry above.
    group: ['@radix-ui/*', '!@radix-ui/react-dialog'],
    message:
      'Radix primitives come from `@meimberg/ui/ui/*` (or a DS component). If a primitive is missing, add it to the DS instead of importing Radix directly.',
  },
]

/** Selector objects for `no-restricted-syntax`. */
export const restrictedSyntax = [
  {
    selector: "JSXOpeningElement[name.name='input']",
    message:
      'Raw `<input>` is not allowed. Use `<TextField>` from `@meimberg/ui` (or `@meimberg/ui/ui/input` for inline edits in lists). Rare native cases (type="file", type="color", …): inline disable with a reason.',
  },
  {
    selector: "JSXOpeningElement[name.name='textarea']",
    message: 'Raw `<textarea>` is not allowed. Use `<TextField as="textarea">` from `@meimberg/ui`.',
  },
  {
    selector: "JSXOpeningElement[name.name='select']",
    message:
      'Raw `<select>` is not allowed. Use `<Select>` from `@meimberg/ui` (form field or `variant="pill"`), or `<Combobox>` for searchable/rich lists.',
  },
  {
    selector: "JSXOpeningElement[name.name='h1'] > JSXAttribute[name.name='className'] > Literal[value=/\\bheading-1\\b/]",
    message:
      '`<h1 className="heading-1">` belongs in the page header. Compose pages with `<Page>` / `<ListPage>` from `@meimberg/ui` (`leading` / `meta` slots for hero variants).',
  },
  {
    selector: 'Literal[value=/max-w-\\[1440px\\]/]',
    message:
      '`max-w-[1440px]` lives only in `<PageContainer>` from `@meimberg/ui`. Compose pages with `<Page>` / `<ListPage>` (they bring the container), otherwise `<PageContainer>` / `<PageContainer padded={false}>`.',
  },
  {
    // The four card-frame classes in any order within one string literal.
    selector:
      'Literal[value=/\\bbg-card\\b(?=[^"]*\\bborder\\b)(?=[^"]*\\brounded-lg\\b)(?=[^"]*\\bshadow-card\\b)/]',
    message:
      'Inline card frame (bg-card + border + rounded-lg + shadow-card) is not allowed. Use `<Dashlet>` from `@meimberg/ui` for a card of an overview page or `<Card>` from `@meimberg/ui/ui/card`.',
  },
  {
    selector: 'Literal[value=/\\bhover-lift\\b/]',
    message:
      '`hover-lift` is not part of the DS (no movement on hover). Use `<Card interactive>` from `@meimberg/ui/ui/card`.',
  },
  {
    selector: "CallExpression[callee.name='setTheme']",
    message: 'Theme switching goes through `<ThemeToggle>` from `@meimberg/ui`; do not call `setTheme(...)` in app code.',
  },
]

/**
 * Entries for `no-restricted-imports` → `paths`: page files compose the page
 * skeleton via `Page` / `ListPage` instead of stacking `PageContainer` and
 * `PageHeader` by hand. Opt-in, because it only applies to the app's route
 * files (e.g. Next `app/**`); components that intentionally render a
 * `PageHeader` inside an existing container (hero headers) stay outside the
 * file set or are listed in `ignores`.
 */
export const pageCompositionPaths = [
  {
    name: '@meimberg/ui',
    importNames: ['PageHeader'],
    message:
      'Pages use `<Page>` / `<ListPage>` from `@meimberg/ui` (props `title`, `description`, `leading`, `meta`, `actions`) instead of `<PageHeader>`.',
  },
  {
    name: '@meimberg/ui',
    importNames: ['PageContainer'],
    message:
      'Pages use `<Page>` / `<ListPage>` from `@meimberg/ui`; they bring the `PageContainer` (`contained={false}` when a layout already provides it).',
  },
]

/**
 * Flat-config block for the page-composition rule. Carries the base DS lists
 * as well, because a later `no-restricted-imports` setting replaces an
 * earlier one for the same files: place it after `recommended`.
 *
 *   ...pageComposition(['app/**\/*.tsx'], {ignores: ['app/**\/_components/**']})
 *
 * @param {string[]} files Globs of the app's route/page files.
 * @param {{ignores?: string[]}} [options] Globs exempt from the rule (hero components etc.).
 */
export function pageComposition(files, {ignores = []} = {}) {
  return [
    {
      name: '@meimberg/ui/page-composition',
      files,
      ignores,
      rules: {
        'no-restricted-imports': [
          'error',
          {paths: [...restrictedImportPaths, ...pageCompositionPaths], patterns: restrictedImportPatterns},
        ],
      },
    },
  ]
}

/** Ready-made flat config for apps without own restriction lists. Needs a TS/JSX parser from the app config (e.g. eslint-config-next). */
// Icon-Props der DS-Komponenten (`icon`) sind
// Komponenten-Referenzen. Eine Server-Komponente kann eine Funktion nicht an
// eine Client-Komponente übergeben — Next.js bricht dann erst zur Laufzeit ab
// ("Functions cannot be passed directly to Client Components"), Build und
// Typecheck merken nichts. Die Regel meldet solche Übergaben in Dateien ohne
// `'use client'`. Abhilfe: das Stück in eine eigene Client-Komponente ziehen
// (oder, wenn die Datei ohnehin nur aus Client-Code importiert wird,
// `'use client'` ergänzen).
const DEFAULT_ICON_PROPS = ['icon']

function isUseClient(program) {
  return program.body.some(
    node => node.type === 'ExpressionStatement' && node.directive === 'use client',
  )
}

/** Komponenten-Referenz: `Inbox`, `Icons.Inbox` (Großbuchstabe am Ende). */
function isComponentRef(expr) {
  if (expr.type === 'Identifier') return /^[A-Z]/.test(expr.name)
  if (expr.type === 'MemberExpression' && !expr.computed && expr.property.type === 'Identifier') {
    return /^[A-Z]/.test(expr.property.name)
  }
  return false
}

const noServerIconProps = {
  meta: {
    type: 'problem',
    docs: {description: 'Disallow passing icon components from Server Components to @meimberg/ui client components.'},
    schema: [
      {
        type: 'object',
        properties: {props: {type: 'array', items: {type: 'string'}}},
        additionalProperties: false,
      },
    ],
    messages: {
      serverIcon:
        '`{{prop}}={{{name}}}` passes a component from a Server Component to a client component — Next.js fails at runtime. Move this JSX into a client component, or add `\'use client\'` if the file is only imported from client code.',
    },
  },
  create(context) {
    const props = new Set(context.options[0]?.props ?? DEFAULT_ICON_PROPS)
    let server = false
    return {
      Program(node) {
        server = !isUseClient(node)
      },
      JSXAttribute(node) {
        if (!server || node.name.type !== 'JSXIdentifier' || !props.has(node.name.name)) return
        const value = node.value
        if (!value || value.type !== 'JSXExpressionContainer' || !isComponentRef(value.expression)) return
        context.report({
          node,
          messageId: 'serverIcon',
          data: {prop: node.name.name, name: context.sourceCode.getText(value.expression)},
        })
      },
    }
  },
}


// Raw timings bypass the motion tokens: a `duration-200` or `ease-in-out` in a
// class list decides the speed of one component on its own. Components name a
// role (`motion-feedback`, `motion-overlay`, `motion-panel`, `motion-layout`,
// `motion-move`) and the tokens decide. `transition-all` is reported as well:
// it animates properties nobody chose. The important modifier may stand before
// or after the class (`!duration-200`, `duration-200!`); `duration-(--x)` is the
// v4 variable form.
const RAW_MOTION =
  /(?:^|[\s:])!?(duration-(?:\d+|\[[^\]\s]*\]|\(--[^)\s]*\))|ease-(?:in-out|linear|in|out|\[[^\]\s]*\]|\(--[^)\s]*\))|transition-all)!?(?=$|\s)/g

// Only class contexts are checked: literals inside a `className` / `class`
// attribute and inside the arguments of these class helpers, at any depth.
const CLASS_ATTRIBUTES = new Set(['className', 'class'])
const CLASS_HELPERS = new Set(['cn', 'clsx', 'cva', 'twMerge', 'twJoin'])

function isClassContext(node, ancestors) {
  let child = node
  for (let i = ancestors.length - 1; i >= 0; i--) {
    const ancestor = ancestors[i]
    if (
      ancestor.type === 'JSXAttribute' &&
      ancestor.name.type === 'JSXIdentifier' &&
      CLASS_ATTRIBUTES.has(ancestor.name.name)
    ) {
      return true
    }
    if (
      ancestor.type === 'CallExpression' &&
      ancestor.callee.type === 'Identifier' &&
      CLASS_HELPERS.has(ancestor.callee.name) &&
      ancestor.arguments.includes(child)
    ) {
      return true
    }
    child = ancestor
  }
  return false
}

const noRawMotion = {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Disallow raw duration, easing and transition-all classes in class contexts (className, cn/clsx/cva/twMerge/twJoin); use the motion roles.',
    },
    schema: [],
    messages: {
      rawMotion:
        '`{{token}}` sets a raw timing. Use a motion role instead: `motion-feedback`, `motion-overlay`, `motion-panel`, `motion-layout` or `motion-move` (plain `transition-colors` / `transition-opacity` already follow the tokens).',
    },
  },
  create(context) {
    function check(node, text) {
      const matches = [...text.matchAll(RAW_MOTION)]
      if (matches.length === 0 || !isClassContext(node, context.sourceCode.getAncestors(node))) return
      for (const match of matches) {
        context.report({node, messageId: 'rawMotion', data: {token: match[1]}})
      }
    }
    return {
      Literal(node) {
        if (typeof node.value === 'string') check(node, node.value)
      },
      TemplateElement(node) {
        check(node, node.value.cooked ?? node.value.raw)
      },
    }
  },
}

// The fill colour of a tone (`--primary`, `--success`, `--warning`, `--info`,
// `--destructive`) is made for surfaces, tints, borders and dots; as a text or
// icon colour it falls below 4.5:1 on neutral surfaces. Text and icons in a
// tone use `text-<tone>-text`. Only class contexts are checked, as for
// `no-raw-motion`; `text-<tone>-foreground` and `text-<tone>-text` do not match,
// because the class must end after the tone.
const TONES = ['primary', 'success', 'warning', 'info', 'destructive', 'ai']
const TONE_TEXT = new RegExp(String.raw`(?<![\w-])text-(${TONES.join('|')})(?![\w-])`, 'g')

const noRawToneText = {
  meta: {
    type: 'problem',
    fixable: 'code',
    docs: {
      description:
        'Disallow the fill colour of a tone as text colour (`text-success` and the like) in class contexts; use `text-<tone>-text`.',
    },
    schema: [],
    messages: {
      toneText:
        '`text-{{tone}}` uses the fill colour of the tone as text colour and falls below a contrast of 4.5:1. Use `text-{{tone}}-text` for text and icons in the tone; `bg-{{tone}}` with `text-{{tone}}-foreground` is the filled surface.',
    },
  },
  create(context) {
    const {sourceCode} = context
    function check(node) {
      const text = sourceCode.getText(node)
      const matches = [...text.matchAll(TONE_TEXT)]
      if (matches.length === 0 || !isClassContext(node, sourceCode.getAncestors(node))) return
      const start = node.range[0]
      for (const match of matches) {
        const from = start + match.index
        const to = from + match[0].length
        context.report({
          node,
          loc: {start: sourceCode.getLocFromIndex(from), end: sourceCode.getLocFromIndex(to)},
          messageId: 'toneText',
          data: {tone: match[1]},
          fix: fixer => fixer.replaceTextRange([from, to], `text-${match[1]}-text`),
        })
      }
    }
    return {
      Literal(node) {
        if (typeof node.value === 'string') check(node)
      },
      TemplateElement: check,
    }
  },
}

// Strengths live in the roles layer (`tokens/roles.css`). A class that sets one
// itself, an opacity on a colour (`bg-primary/10`, `border-success/30`,
// `hover:bg-accent/40`) or a colour value of its own (`bg-[color-mix(…)]`,
// `bg-[#fff]`, `shadow-[0_0_0_3px_hsl(…)]`), makes one block draw a meaning at
// its own strength. A block names a role (`state-tinted tint-*`, `state-soft`,
// `state-hover`, `callout`, `line-subtle`, `text-faint`, `scrim`, …) instead.
// Besides class contexts, a string that consists only of class tokens counts
// (`const ACTIVE = 'border-primary/30 bg-primary/10'`), because class lists
// live in constants as often as in `cn()`.
const STRENGTH_PREFIX =
  '(?:bg|border(?:-[xytrblse])?|divide|text|ring|inset-ring|ring-offset|fill|stroke|from|via|to|outline|shadow|inset-shadow|decoration|caret|accent|placeholder)'
const TEXT_SIZES = new Set(['xs', 'sm', 'base', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl', '7xl', '8xl', '9xl'])
const OPACITY_CLASS = new RegExp(String.raw`^-?${STRENGTH_PREFIX}-([a-z][a-z0-9-]*)/(?:\d+|\[[^\]]+\]|\([^)]+\))$`)
const ARBITRARY_CLASS = new RegExp(String.raw`^-?${STRENGTH_PREFIX}-\[(.*)\]$`)
const COLOUR_VALUE = /#[0-9a-f]{3,8}(?![\w-])|(?<![a-z-])(?:hsla?|rgba?|oklch|oklab|lab|lch|hwb|color-mix|color)\(/i
const CLASS_TOKEN = /^[!\w:\-/[\]()%.#&>*=+'"~|$@]+$/
const BARE_UTILITIES = new Set([
  'flex', 'grid', 'block', 'inline', 'hidden', 'relative', 'absolute', 'fixed', 'sticky', 'border', 'rounded', 'shadow',
  'truncate', 'underline', 'italic', 'transition', 'ring', 'outline', 'group', 'peer', 'contents', 'container', 'static',
])

/** The class of a token without its variants and the important modifier, or null. */
function baseClass(token) {
  let depth = 0
  let cut = -1
  for (let i = 0; i < token.length; i++) {
    const ch = token[i]
    if (ch === '[' || ch === '(') depth++
    else if (ch === ']' || ch === ')') depth--
    else if (ch === ':' && depth === 0) cut = i
  }
  return token.slice(cut + 1).replace(/^!/, '').replace(/!$/, '')
}

/** The tokens of a class list that set a strength of their own. */
function rawStrengths(text) {
  const found = []
  for (const token of text.split(/\s+/)) {
    if (token === '') continue
    const base = baseClass(token)
    const opacity = OPACITY_CLASS.exec(base)
    if (opacity !== null && !(base.startsWith('text-') && TEXT_SIZES.has(opacity[1]))) found.push(token)
    else if (opacity === null) {
      const arbitrary = ARBITRARY_CLASS.exec(base)
      if (arbitrary !== null && COLOUR_VALUE.test(arbitrary[1])) found.push(token)
    }
  }
  return found
}

/** A string that consists only of class tokens: each has a hyphen, a variant or a bracket, or is a bare utility. */
function isClassList(text) {
  const tokens = text.split(/\s+/).filter(token => token !== '')
  return (
    tokens.length > 0 &&
    tokens.every(token => {
      const flat = token.replace(/\[[^\]]*\]|\([^)]*\)/g, 'x')
      return CLASS_TOKEN.test(flat) && (/[-:[]/.test(flat) || BARE_UTILITIES.has(flat))
    })
  )
}

/** Where a class list may stand outside a class context: a constant, an object or array member, a branch of a condition. */
function isListPosition(node, ancestors) {
  const parent = ancestors[ancestors.length - 1]
  if (parent === undefined) return false
  switch (parent.type) {
    case 'VariableDeclarator':
      return parent.init === node
    case 'Property':
      return parent.value === node
    case 'ArrayExpression':
    case 'LogicalExpression':
      return true
    case 'ConditionalExpression':
      return parent.test !== node
    case 'TemplateLiteral':
      return false
    default:
      return false
  }
}

const noRawStrength = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow opacity modifiers on colour utilities and colour values of their own in class strings; use the roles of `tokens/roles.css`.',
    },
    schema: [],
    messages: {
      rawStrength:
        '`{{token}}` sets a strength of its own. Name a role instead: `state-tinted tint-*`, `state-soft`, `state-solid`, `state-hover`, `callout`, `line-subtle`, `text-faint`, `scrim`, `ring-focus` or `ring-halo` (see `tokens/roles.css`); a theme changes a role once for every block.',
    },
  },
  create(context) {
    const {sourceCode} = context
    // A test names the classes it expects as plain strings.
    const isTestFile = /\.test\.[cm]?[jt]sx?$/.test(context.filename)
    function check(node, text) {
      const found = rawStrengths(text)
      if (found.length === 0) return
      const ancestors = sourceCode.getAncestors(node)
      const inList = !isTestFile && node.type === 'Literal' && isListPosition(node, ancestors) && isClassList(text)
      if (!isClassContext(node, ancestors) && !inList) return
      for (const token of found) context.report({node, messageId: 'rawStrength', data: {token}})
    }
    return {
      Literal(node) {
        if (typeof node.value === 'string') check(node, node.value)
      },
      TemplateElement(node) {
        check(node, node.value.cooked ?? node.value.raw)
      },
    }
  },
}

// The scales of `docs/gestaltung.md`: space on the 4 px grid (2, 4, 6, 8, 12, 16, 24, 32, 48, 64 px; 2 and 6 only
// inside a control), type in the roles of `tokens/system.css`, radii in the five steps of `--radius`.
const SPACE_UTILITY = /^-?(?:p[xytblrse]?|m[xytblrse]?|gap(?:-[xy])?|space-[xy])-(.+)$/
// The steps of Tailwind's spacing scale that fall between the steps of the grid.
const OFF_GRID_STEPS = new Set(['2.5', '3.5', '4.5', '5', '5.5', '6.5', '7', '7.5', '9', '10', '11', '14'])
// A string under one of these keys is data (an id, a value), never a class list.
const DATA_KEYS = new Set(['id', 'key', 'value', 'label', 'name'])
const TAILWIND_TYPE = /^text-(?:xs|sm|base|lg|[2-9]?xl)$/
const ARBITRARY_TYPE = /^text-\[\d+(?:\.\d+)?(?:px|rem)\]$/
const ARBITRARY_RADIUS = /^rounded(?:-[trbl]{1,2})?-\[\d+(?:\.\d+)?px\]$/

function offScale(text) {
  const found = []
  for (const token of text.split(/\s+/)) {
    if (token === '') continue
    const base = baseClass(token).replace(/!$/, '')
    const space = SPACE_UTILITY.exec(base)
    if (space !== null) {
      const step = space[1]
      if (OFF_GRID_STEPS.has(step)) found.push(token)
    } else if (TAILWIND_TYPE.test(base) || ARBITRARY_TYPE.test(base) || ARBITRARY_RADIUS.test(base)) found.push(token)
  }
  return found
}

const noOffScale = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow spacing, type sizes and radii outside the scales of `docs/gestaltung.md`.',
    },
    schema: [],
    messages: {
      offScale:
        '`{{token}}` lies outside the scale. Space takes 0.5, 1, 1.5, 2, 3, 4, 6, 8, 12 or 16 (2 to 64 px); type takes a role (`caption`, `body`, `heading-3`, …); a radius takes `rounded-sm`, `-md`, `-lg`, `-xl` or `-full`. A value between two steps goes to the nearer one (see docs/gestaltung.md).',
    },
  },
  create(context) {
    const {sourceCode} = context
    const isTestFile = /\.test\.[cm]?[jt]sx?$/.test(context.filename)
    if (isTestFile) return {}
    function check(node, text) {
      const found = offScale(text)
      if (found.length === 0) return
      const ancestors = sourceCode.getAncestors(node)
      const parent = ancestors[ancestors.length - 1]
      if (parent?.type === 'Property' && parent.value === node && DATA_KEYS.has(parent.key?.name ?? parent.key?.value)) return
      const inList = node.type === 'Literal' && isListPosition(node, ancestors) && isClassList(text)
      if (!isClassContext(node, ancestors) && !inList) return
      for (const token of found) context.report({node, messageId: 'offScale', data: {token}})
    }
    return {
      Literal(node) {
        if (typeof node.value === 'string') check(node, node.value)
      },
      TemplateElement(node) {
        check(node, node.value.cooked ?? node.value.raw)
      },
    }
  },
}

// The list rules look at components of the library. A component counts as one
// when its name is imported from a module whose specifier matches one of the
// `sources` patterns (default: the root barrel `@meimberg/ui`); a renamed
// import and a namespace import are followed. A rule reads one file and never
// the data flow between files.
const DEFAULT_SOURCES = ['^@meimberg/ui$']

const SOURCES_SCHEMA = [
  {
    type: 'object',
    properties: {sources: {type: 'array', items: {type: 'string'}}},
    additionalProperties: false,
  },
]

const exportedName = node => (node.type === 'Identifier' ? node.name : String(node.value))

/** The imports of a file that come from the library. */
function libraryImports(context) {
  const patterns = (context.options[0]?.sources ?? DEFAULT_SOURCES).map(source => new RegExp(source))
  const named = new Map()
  const namespaces = new Set()
  const declarations = []
  for (const node of context.sourceCode.ast.body) {
    const isImport = node.type === 'ImportDeclaration'
    const isReExport = node.type === 'ExportNamedDeclaration' && node.source != null
    if (!isImport && !isReExport) continue
    if (!patterns.some(pattern => pattern.test(String(node.source.value)))) continue
    declarations.push(node)
    if (!isImport) continue
    for (const specifier of node.specifiers) {
      if (specifier.type === 'ImportSpecifier') named.set(specifier.local.name, exportedName(specifier.imported))
      else if (specifier.type === 'ImportNamespaceSpecifier') namespaces.add(specifier.local.name)
    }
  }
  return {
    declarations,
    /** Library export behind a JSX element name (`<ListPage>`, `<UI.ListPage>`), else null. */
    component(name) {
      if (name.type === 'JSXIdentifier') return named.get(name.name) ?? null
      if (name.type === 'JSXMemberExpression' && name.object.type === 'JSXIdentifier' && namespaces.has(name.object.name)) {
        return name.property.name
      }
      return null
    },
    /** Library export behind a type name (`ListPageProps`, `UI.ListPageProps`), else null. */
    type(name) {
      if (name.type === 'Identifier') return named.get(name.name) ?? null
      if (name.type === 'TSQualifiedName' && name.left.type === 'Identifier' && namespaces.has(name.left.name)) {
        return name.right.name
      }
      return null
    },
  }
}

function findVariable(sourceCode, node, name) {
  for (let scope = sourceCode.getScope(node); scope; scope = scope.upper) {
    const variable = scope.set.get(name)
    if (variable) return variable
  }
  return null
}

const typeArgumentsOf = node => (node.typeArguments ?? node.typeParameters)?.params ?? []

const propertyName = node => {
  if (node.computed) return node.key.type === 'Literal' ? String(node.key.value) : null
  if (node.key.type === 'Identifier') return node.key.name
  return node.key.type === 'Literal' ? String(node.key.value) : null
}

/** String literals a type names as keys: `'a'` or `'a' | 'b'`. */
function literalKeys(type) {
  if (type.type === 'TSLiteralType' && type.literal.type === 'Literal' && typeof type.literal.value === 'string') {
    return [type.literal.value]
  }
  if (type.type === 'TSUnionType') return type.types.flatMap(literalKeys)
  return []
}

const formatList = names => names.map(name => `\`${name}\``).join(', ')

const TRANSPARENT_EXPRESSIONS = new Set(['TSAsExpression', 'TSSatisfiesExpression', 'TSNonNullExpression', 'TSTypeAssertion'])
const TRANSPARENT_TYPES = new Set(['Partial', 'Required', 'Readonly'])
const MAX_RESOLVE_DEPTH = 6

const isFunction = node =>
  node != null &&
  (node.type === 'FunctionDeclaration' || node.type === 'FunctionExpression' || node.type === 'ArrowFunctionExpression')

/** Child nodes of a node, in source order. */
function childNodes(sourceCode, node) {
  const children = []
  for (const key of sourceCode.visitorKeys[node.type] ?? []) {
    const value = node[key]
    for (const child of Array.isArray(value) ? value : [value]) {
      if (child != null && typeof child.type === 'string') children.push(child)
    }
  }
  return children
}

/** Return statements of a function body, without those of functions nested in it. */
function returnStatements(sourceCode, node, found = []) {
  if (isFunction(node)) return found
  if (node.type === 'ReturnStatement') found.push(node)
  else for (const child of childNodes(sourceCode, node)) returnStatements(sourceCode, child, found)
  return found
}

/**
 * Reads the property names of an object from what one file shows: an object
 * literal, a constant, a typed parameter, the result of a function declared in
 * the file. Returns an empty set for everything else.
 */
function createKeyReader(context) {
  const {sourceCode} = context
  const typeDeclarations = new Map()
  for (const statement of sourceCode.ast.body) {
    const declaration =
      statement.type === 'ExportNamedDeclaration' && statement.declaration ? statement.declaration : statement
    if (declaration.type === 'TSInterfaceDeclaration' || declaration.type === 'TSTypeAliasDeclaration') {
      typeDeclarations.set(declaration.id.name, declaration)
    }
  }

  function memberKeys(members) {
    const keys = new Set()
    for (const member of members) {
      if (member.type !== 'TSPropertySignature') continue
      const name = propertyName(member)
      if (name !== null) keys.add(name)
    }
    return keys
  }

  function typeKeys(type, depth = 0) {
    const keys = new Set()
    if (type == null || depth > MAX_RESOLVE_DEPTH) return keys
    const add = other => other.forEach(key => keys.add(key))
    if (type.type === 'TSTypeLiteral') add(memberKeys(type.members))
    else if (type.type === 'TSIntersectionType' || type.type === 'TSUnionType') {
      for (const part of type.types) add(typeKeys(part, depth + 1))
    } else if (type.type === 'TSTypeReference' && type.typeName.type === 'Identifier') {
      const name = type.typeName.name
      const args = typeArgumentsOf(type)
      const declaration = typeDeclarations.get(name)
      if (declaration?.type === 'TSInterfaceDeclaration') add(memberKeys(declaration.body.body))
      else if (declaration?.type === 'TSTypeAliasDeclaration') add(typeKeys(declaration.typeAnnotation, depth + 1))
      else if (name === 'Pick' && args.length === 2) add(literalKeys(args[1]))
      else if (TRANSPARENT_TYPES.has(name) && args.length === 1) add(typeKeys(args[0], depth + 1))
    }
    return keys
  }

  function functionKeys(fn, depth) {
    if (fn.returnType) return typeKeys(fn.returnType.typeAnnotation, depth)
    if (fn.body.type !== 'BlockStatement') return valueKeys(fn.body, depth)
    const keys = new Set()
    for (const statement of returnStatements(sourceCode, fn.body)) {
      if (statement.argument) valueKeys(statement.argument, depth).forEach(key => keys.add(key))
    }
    return keys
  }

  function variableKeys(identifier, depth, asCall) {
    const keys = new Set()
    const definition = findVariable(sourceCode, identifier, identifier.name)?.defs[0]
    if (!definition) return keys
    const add = other => other.forEach(key => keys.add(key))
    if (asCall) {
      if (definition.type === 'FunctionName') add(functionKeys(definition.node, depth))
      else if (definition.type === 'Variable' && isFunction(definition.node.init)) add(functionKeys(definition.node.init, depth))
    } else if (definition.type === 'Variable' && definition.node.id.type === 'Identifier') {
      add(typeKeys(definition.node.id.typeAnnotation?.typeAnnotation, depth))
      if (definition.node.init) add(valueKeys(definition.node.init, depth))
    } else if (definition.type === 'Parameter' && definition.name.typeAnnotation) {
      add(typeKeys(definition.name.typeAnnotation.typeAnnotation, depth))
    }
    return keys
  }

  function valueKeys(node, depth = 0) {
    const keys = new Set()
    if (node == null || depth > MAX_RESOLVE_DEPTH) return keys
    const add = other => other.forEach(key => keys.add(key))
    if (TRANSPARENT_EXPRESSIONS.has(node.type)) add(valueKeys(node.expression, depth + 1))
    else if (node.type === 'ObjectExpression') {
      for (const property of node.properties) {
        if (property.type === 'SpreadElement') add(valueKeys(property.argument, depth + 1))
        else {
          const name = propertyName(property)
          if (name !== null) keys.add(name)
        }
      }
    } else if (node.type === 'ConditionalExpression') {
      add(valueKeys(node.consequent, depth + 1))
      add(valueKeys(node.alternate, depth + 1))
    } else if (node.type === 'LogicalExpression') {
      add(valueKeys(node.left, depth + 1))
      add(valueKeys(node.right, depth + 1))
    } else if (node.type === 'Identifier') add(variableKeys(node, depth + 1, false))
    else if (node.type === 'CallExpression') {
      const {callee} = node
      const memo =
        (callee.type === 'Identifier' && callee.name === 'useMemo') ||
        (callee.type === 'MemberExpression' && callee.property.type === 'Identifier' && callee.property.name === 'useMemo')
      if (memo && isFunction(node.arguments[0])) add(functionKeys(node.arguments[0], depth + 1))
      else if (callee.type === 'Identifier') add(variableKeys(callee, depth + 1, true))
    }
    return keys
  }

  return {valueKeys}
}

// The list templates: `ListPage` (ST-01) and `ListDetailPage` (ST-02), which
// carries every zone of the list page. The list rules treat both alike.
const LIST_TEMPLATES = new Set(['ListPage', 'ListDetailPage'])
const LIST_TEMPLATE_PROPS = new Set(['ListPageProps', 'ListDetailPageProps'])

// The free slots of the v3 list page. In v4 filters, search, sorting and views
// are no content an app passes in: they follow from the fields and the
// collection (R-03, R-04, R-09).
const LIST_PAGE_SLOTS = new Set(['filters', 'view', 'search', 'filterActions', 'filterBelow', 'filterTint'])
const REMOVED_SLOTS = new Map([
  ['ListPage', LIST_PAGE_SLOTS],
  ['ListDetailPage', LIST_PAGE_SLOTS],
  ['FilterBar', new Set(['filters', 'view', 'search', 'actions', 'below', 'tint'])],
])

const COLLECTION_INSTEAD =
  'Filters, search, sorting and views come from fields and a collection: describe the fields, create the collection with `useCollection` and pass it as `<ListPage collection={…}>`.'

const noFreeListSlots = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow the removed v3 slot props of ListPage, ListDetailPage and FilterBar, the import of FilterBar and type references to those props.',
    },
    schema: SOURCES_SCHEMA,
    messages: {
      removedProp: `\`{{prop}}\` on \`<{{component}}>\` is a free slot of v3 and does not exist any more. ${COLLECTION_INSTEAD}`,
      removedSpread: `This spread passes the removed slot props {{props}} to \`<{{component}}>\`. ${COLLECTION_INSTEAD}`,
      removedComponent: `\`FilterBar\` does not exist any more. ${COLLECTION_INSTEAD}`,
      removedType: `This type names the removed slot props {{props}} of \`{{type}}\`. ${COLLECTION_INSTEAD}`,
    },
  },
  create(context) {
    const library = libraryImports(context)
    const reader = createKeyReader(context)

    const isListPageProps = type =>
      type.type === 'TSTypeReference' && LIST_TEMPLATE_PROPS.has(library.type(type.typeName))

    function reportType(node, source, keyType) {
      const props = literalKeys(keyType).filter(key => LIST_PAGE_SLOTS.has(key))
      if (props.length > 0) {
        context.report({node, messageId: 'removedType', data: {props: formatList(props), type: library.type(source.typeName)}})
      }
    }

    return {
      Program() {
        for (const declaration of library.declarations) {
          for (const specifier of declaration.specifiers) {
            const name =
              specifier.type === 'ImportSpecifier'
                ? exportedName(specifier.imported)
                : specifier.type === 'ExportSpecifier'
                  ? exportedName(specifier.local)
                  : null
            if (name === 'FilterBar') context.report({node: specifier, messageId: 'removedComponent'})
          }
        }
      },
      JSXOpeningElement(node) {
        const component = library.component(node.name)
        const removed = REMOVED_SLOTS.get(component)
        if (!removed) return
        if (component === 'FilterBar' && node.name.type === 'JSXMemberExpression') {
          context.report({node: node.name, messageId: 'removedComponent'})
        }
        const tag = context.sourceCode.getText(node.name)
        for (const attribute of node.attributes) {
          if (attribute.type === 'JSXAttribute') {
            if (attribute.name.type === 'JSXIdentifier' && removed.has(attribute.name.name)) {
              context.report({node: attribute, messageId: 'removedProp', data: {prop: attribute.name.name, component: tag}})
            }
            continue
          }
          const props = [...reader.valueKeys(attribute.argument)].filter(key => removed.has(key))
          if (props.length > 0) {
            context.report({node: attribute, messageId: 'removedSpread', data: {props: formatList(props), component: tag}})
          }
        }
      },
      TSIndexedAccessType(node) {
        if (isListPageProps(node.objectType)) reportType(node, node.objectType, node.indexType)
      },
      TSTypeReference(node) {
        if (node.typeName.type !== 'Identifier' || node.typeName.name !== 'Pick') return
        const [source, keys] = typeArgumentsOf(node)
        if (source && keys && isListPageProps(source)) reportType(node, source, keys)
      },
    }
  },
}

// The intro of a list page shows; it does not steer (R-06, R-08, R-09). A
// handler on an element in it means state beside the collection. The one tile
// that filters does so through `<KpiTile filter={…}>`, which needs no handler.
const HANDLER_PROP = /^on[A-Z]/

const introIsPassive = {
  meta: {
    type: 'problem',
    docs: {description: 'Disallow elements with event handlers in the `intro` of ListPage and ListDetailPage.'},
    schema: SOURCES_SCHEMA,
    messages: {
      handler:
        '`<{{element}}>` in the `intro` of a list page handles {{props}}. The intro holds no state of its own: a tile filters through `<KpiTile filter={…}>`, saved shortcuts are views, grouping and sorting belong to the display menu (R-06, R-08, R-09).',
    },
  },
  create(context) {
    const {sourceCode} = context
    const library = libraryImports(context)
    const reported = new Set()

    function check(opening) {
      if (reported.has(opening)) return
      const props = opening.attributes
        .filter(attribute => attribute.type === 'JSXAttribute' && attribute.name.type === 'JSXIdentifier')
        .map(attribute => attribute.name.name)
        .filter(name => HANDLER_PROP.test(name))
      if (props.length === 0) return
      reported.add(opening)
      context.report({
        node: opening,
        messageId: 'handler',
        data: {element: sourceCode.getText(opening.name), props: formatList(props)},
      })
    }

    // An identifier is followed to what the file assigns to it where it stands
    // for rendered content: as the whole value, as a branch of a condition, as
    // an array element or as a child in braces.
    function visit(node, variables) {
      if (node == null) return
      if (node.type === 'Identifier') {
        const variable = findVariable(sourceCode, node, node.name)
        if (!variable || variables.has(variable)) return
        variables.add(variable)
        for (const reference of variable.references) {
          if (reference.writeExpr) visit(reference.writeExpr, variables)
        }
        return
      }
      walk(node, variables)
    }

    function walk(node, variables) {
      if (node.type === 'JSXOpeningElement') check(node)
      const follow = []
      if (node.type === 'ConditionalExpression') follow.push(node.consequent, node.alternate)
      else if (node.type === 'LogicalExpression') follow.push(node.left, node.right)
      else if (node.type === 'ArrayExpression') follow.push(...node.elements)
      else if (
        node.type === 'JSXExpressionContainer' &&
        (node.parent.type === 'JSXElement' || node.parent.type === 'JSXFragment')
      ) {
        follow.push(node.expression)
      }
      for (const child of childNodes(sourceCode, node)) {
        if (child.type !== 'Identifier') walk(child, variables)
        else if (follow.includes(child)) visit(child, variables)
      }
    }

    return {
      JSXAttribute(node) {
        if (node.name.type !== 'JSXIdentifier' || node.name.name !== 'intro' || node.value == null) return
        if (!LIST_TEMPLATES.has(library.component(node.parent.name))) return
        const variables = new Set()
        if (node.value.type === 'JSXExpressionContainer') visit(node.value.expression, variables)
        else walk(node.value, variables)
      },
    }
  },
}

// A collection has one place for its filters, its search and its display
// (R-02). On a list page that is `ListPage`; inside another page it is a
// `CollectionSection` (R-20). A table or row list that stands bare in a
// `Page` has neither.
const COLLECTION_CONTENT = new Set(['DataTable', 'CollectionTable', 'CollectionList', 'CollectionTiles', 'RowList'])

const collectionNeedsList = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow collection content (DataTable, CollectionTable, CollectionList, CollectionTiles, RowList) in a file that renders Page, outside of CollectionSection.',
    },
    schema: SOURCES_SCHEMA,
    messages: {
      bare: '`<{{component}}>` stands in a `<Page>` without a collection around it. A collection lives in `<ListPage>`, `<ListDetailPage>` or a `<CollectionSection>` (R-02, R-20).',
    },
  },
  create(context) {
    const library = libraryImports(context)
    let rendersPage = false
    let rendersListPage = false
    const bare = []

    function insideSection(opening) {
      for (let node = opening.parent.parent; node; node = node.parent) {
        if (node.type === 'JSXElement' && library.component(node.openingElement.name) === 'CollectionSection') return true
      }
      return false
    }

    return {
      JSXOpeningElement(node) {
        const component = library.component(node.name)
        if (component === 'Page') rendersPage = true
        else if (LIST_TEMPLATES.has(component)) rendersListPage = true
        else if (COLLECTION_CONTENT.has(component) && !insideSection(node)) bare.push(node)
      },
      'Program:exit'() {
        if (!rendersPage || rendersListPage) return
        for (const node of bare) {
          context.report({node, messageId: 'bare', data: {component: context.sourceCode.getText(node.name)}})
        }
      },
    }
  },
}

// Toolbar, filter menu, display menu, view tabs and filter row are zones of
// the list templates (R-01, R-02). An app does not place them; it gets them
// from `ListPage`, and inside a page from `CollectionSection toolbar`.
const TOOLBAR_PARTS = new Set(['Toolbar', 'FilterMenu', 'FilterControl', 'DisplayMenu', 'ViewTabs', 'FilterRow'])

const toolbarOnlyInList = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow Toolbar, FilterMenu, FilterControl, DisplayMenu, ViewTabs and FilterRow in app code; the list templates render them.',
    },
    schema: SOURCES_SCHEMA,
    messages: {
      part: '`<{{component}}>` is a zone of the list templates, not a part for app code. `<ListPage>` and `<ListDetailPage>` bring view tabs, toolbar and filter row; inside a page `<CollectionSection toolbar>` brings the toolbar (R-01, R-02).',
    },
  },
  create(context) {
    const library = libraryImports(context)
    return {
      JSXOpeningElement(node) {
        if (!TOOLBAR_PARTS.has(library.component(node.name))) return
        context.report({node, messageId: 'part', data: {component: context.sourceCode.getText(node.name)}})
      },
    }
  },
}

// The containers set the form of their entries (E-08). Action zones take
// actions as data (`Action[]`, `RowActions`) and give each its size and
// variant; the content of a row or tile and the passive parts of a header
// hold no control of their own, because the zone beside them has one place for
// actions. A rule reads one file: a part that comes from a helper declared in
// it is followed, one from another file is not.
const BUTTON_ELEMENTS = new Set(['button'])
const BUTTON_COMPONENTS = new Set(['Button', 'IconButton', 'ActionButton', 'ActionMenu'])

/** Where an action of each zone goes instead, by component and prop. */
const RENDER_ZONES = new Map([
  ['CollectionTiles', new Map([['renderTile', 'rowActions']])],
  ['CollectionList', new Map([['renderRow', 'rowActions']])],
  ['RowList', new Map([['renderRow', 'rowActions']])],
])
const HEADER_PASSIVE = new Map([
  ['title', 'actions'],
  ['description', 'actions'],
  ['leading', 'actions'],
])
const RECORD_HEADER_PASSIVE = new Map([...HEADER_PASSIVE, ['identifier', 'actions']])
const PASSIVE_ZONES = new Map([
  ['Page', HEADER_PASSIVE],
  ['PageHeader', HEADER_PASSIVE],
  ['ListPage', HEADER_PASSIVE],
  ['ListDetailPage', HEADER_PASSIVE],
  ['RecordPage', RECORD_HEADER_PASSIVE],
  ['FormPage', new Map([...HEADER_PASSIVE.keys()].map(prop => [prop, 'footerActions']))],
  ['CollectionSection', new Map([['title', 'actions'], ['description', 'actions']])],
  ['FormDialog', new Map([['title', 'headerActions'], ['headerEnd', 'headerActions'], ['caption', 'headerActions']])],
  ['DetailPanel', new Map([['title', 'actions'], ['identifier', 'actions']])],
  ['SectionCardHeader', new Map([['title', 'actions'], ['subtitle', 'actions']])],
  ...['CollectionTiles', 'CollectionList', 'RowList', 'CollectionTable', 'DataTable'].map(component => [
    component,
    new Map([['groupLabel', 'groupActions'], ['groupSummary', 'groupActions'], ['groupDescription', 'groupActions']]),
  ]),
])

const noOwnButtonsInZones = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow own buttons and menus in the content of rows and tiles and in the passive parts of page headers, dialog heads and detail panels; actions go into the action zone as data.',
    },
    schema: SOURCES_SCHEMA,
    messages: {
      row: '`<{{element}}>` in `{{prop}}` of `<{{component}}>` is an own control in a {{entry}}. The actions of a {{entry}} are its row actions: `{{instead}}` gives the direct action and the menu, which the {{entry}} places at the end of its head in the size of the zone (E-08, R-12).',
      passive:
        '`<{{element}}>` in `{{prop}}` of `<{{component}}>` is an own control in a passive part of the zone. Give the action as data in `{{instead}}`: the zone gives it its size and variant and the command palette offers it (E-08).',
    },
  },
  create(context) {
    const {sourceCode} = context
    const library = libraryImports(context)

    function check(opening, data, messageId) {
      const name = opening.name
      const isButton =
        (name.type === 'JSXIdentifier' && BUTTON_ELEMENTS.has(name.name)) || BUTTON_COMPONENTS.has(library.component(name))
      if (!isButton) return
      context.report({node: opening, messageId, data: {...data, element: sourceCode.getText(name)}})
    }

    // Walks what a prop renders, into the functions it passes and the helpers
    // and constants of this file it names.
    function walk(node, visited, visit) {
      if (node == null) return
      if (node.type === 'JSXOpeningElement') visit(node)
      if (node.type === 'Identifier') {
        const variable = findVariable(sourceCode, node, node.name)
        const definition = variable?.defs[0]
        if (!definition || visited.has(variable)) return
        visited.add(variable)
        if (definition.type === 'FunctionName') walk(definition.node.body, visited, visit)
        else if (definition.type === 'Variable' && definition.node.init) walk(definition.node.init, visited, visit)
        return
      }
      for (const child of childNodes(sourceCode, node)) {
        // A property key or a member name is a name, not a value.
        if (child.type === 'Identifier' && ((node.type === 'Property' && node.key === child && !node.computed) || (node.type === 'MemberExpression' && node.property === child && !node.computed))) continue
        if (child.type === 'JSXIdentifier' || child.type === 'JSXMemberExpression') continue
        walk(child, visited, visit)
      }
    }

    return {
      JSXAttribute(node) {
        if (node.name.type !== 'JSXIdentifier' || node.value == null) return
        const tag = node.parent.name
        const component = library.component(tag)
        if (component === null) return
        const prop = node.name.name
        const render = RENDER_ZONES.get(component)?.get(prop)
        const passive = PASSIVE_ZONES.get(component)?.get(prop)
        if (render === undefined && passive === undefined) return
        const data =
          render !== undefined
            ? {component: sourceCode.getText(tag), prop, instead: render, entry: component === 'CollectionTiles' ? 'tile' : 'row'}
            : {component: sourceCode.getText(tag), prop, instead: passive}
        const messageId = render !== undefined ? 'row' : 'passive'
        walk(node.value, new Set(), opening => check(opening, data, messageId))
      },
    }
  },
}

// The chip row of a record (`RecordFields layout="chips"`) gives every chip one
// height, radius and type (E-08). A `Badge` or `Chip` placed beside it brings
// its own form; a read-only fact is a field of the row.
const RAW_CHIPS = new Set(['Badge', 'Chip'])

const isChipsLayout = attribute =>
  attribute.type === 'JSXAttribute' &&
  attribute.name.type === 'JSXIdentifier' &&
  attribute.name.name === 'layout' &&
  attribute.value != null &&
  ((attribute.value.type === 'Literal' && attribute.value.value === 'chips') ||
    (attribute.value.type === 'JSXExpressionContainer' &&
      attribute.value.expression.type === 'Literal' &&
      attribute.value.expression.value === 'chips'))

const noBadgeBesideChipFields = {
  meta: {
    type: 'problem',
    docs: {description: 'Disallow a raw Badge or Chip beside `RecordFields layout="chips"`; a read-only fact is a field of the chip row.'},
    schema: SOURCES_SCHEMA,
    messages: {
      raw: '`<{{element}}>` stands beside the chip row of `<RecordFields layout="chips">` and has another height and form. Make it a field of the row: an entry with `readOnly` reads as a chip of the same family, a value that is not stored is a field with `value: row => …` (E-08).',
    },
  },
  create(context) {
    const library = libraryImports(context)
    return {
      JSXElement(node) {
        const opening = node.openingElement
        if (library.component(opening.name) !== 'RecordFields' || !opening.attributes.some(isChipsLayout)) return
        const parent = node.parent
        if (parent.type !== 'JSXElement' && parent.type !== 'JSXFragment') return
        for (const sibling of parent.children) {
          if (sibling === node || sibling.type !== 'JSXElement') continue
          if (!RAW_CHIPS.has(library.component(sibling.openingElement.name))) continue
          context.report({
            node: sibling.openingElement,
            messageId: 'raw',
            data: {element: context.sourceCode.getText(sibling.openingElement.name)},
          })
        }
      },
    }
  },
}

// Numbers, currencies, percentages and durations have one format each (R-14):
// `formatNumber`, `formatCurrency`, `formatPercent`, `formatDuration`. The
// rule looks at component files only; `toLocaleString` is left alone because
// without type information a number cannot be told from a date.
const COMPONENT_FILE = /\.[jt]sx$/

const isMember = (node, name) =>
  node.type === 'MemberExpression' &&
  ((!node.computed && node.property.type === 'Identifier' && node.property.name === name) ||
    (node.computed && node.property.type === 'Literal' && node.property.value === name))

const noRawNumberFormat = {
  meta: {
    type: 'suggestion',
    docs: {description: 'Disallow `.toFixed()` and `Intl.NumberFormat` in component files; use the format helpers.'},
    schema: [],
    messages: {
      raw: '`{{call}}` formats a number by hand. Use `formatNumber`, `formatCurrency`, `formatPercent` or `formatDuration` from `@meimberg/ui` (R-14).',
    },
  },
  create(context) {
    if (!COMPONENT_FILE.test(context.filename)) return {}
    const isIntlNumberFormat = callee =>
      isMember(callee, 'NumberFormat') && callee.object.type === 'Identifier' && callee.object.name === 'Intl'
    return {
      CallExpression(node) {
        if (isMember(node.callee, 'toFixed')) context.report({node, messageId: 'raw', data: {call: '.toFixed()'}})
        else if (isIntlNumberFormat(node.callee)) context.report({node, messageId: 'raw', data: {call: 'Intl.NumberFormat()'}})
      },
      NewExpression(node) {
        if (isIntlNumberFormat(node.callee)) context.report({node, messageId: 'raw', data: {call: 'new Intl.NumberFormat()'}})
      },
    }
  },
}

/** ESLint-Plugin mit den DS-eigenen Regeln (`meimberg/<regel>`). */
export const plugin = {
  meta: {name: '@meimberg/ui'},
  rules: {
    'no-server-icon-props': noServerIconProps,
    'no-raw-motion': noRawMotion,
    'no-raw-tone-text': noRawToneText,
    'no-raw-strength': noRawStrength,
    'no-off-scale': noOffScale,
    'no-free-list-slots': noFreeListSlots,
    'intro-is-passive': introIsPassive,
    'collection-needs-list': collectionNeedsList,
    'toolbar-only-in-list': toolbarOnlyInList,
    'no-raw-number-format': noRawNumberFormat,
    'no-own-buttons-in-zones': noOwnButtonsInZones,
    'no-badge-beside-chip-fields': noBadgeBesideChipFields,
  },
}

/**
 * Flat-Config-Block für Next-Route-Dateien (z. B. `app/**\/*.tsx`): meldet
 * Icon-Komponenten, die aus Server-Komponenten an Client-Komponenten gehen.
 * Opt-in wie `pageComposition`, weil er vom Datei-Layout der App abhängt.
 */
export function serverComponentRules(files, {ignores = [], props} = {}) {
  return [
    {
      name: '@meimberg/ui/server-components',
      files,
      ignores,
      plugins: {meimberg: plugin},
      rules: {'meimberg/no-server-icon-props': ['error', props ? {props} : {}]},
    },
  ]
}

/**
 * Flat-config block for the motion rule: reports raw `duration-*`, `ease-*`
 * and `transition-all` classes.
 *
 *   ...motionRules(['src/**\/*.{ts,tsx}'], {ignores: ['src/legacy/**']})
 *
 * @param {string[]} files Globs of the files to check.
 * @param {{ignores?: string[]}} [options] Globs exempt from the rule.
 */
export function motionRules(files, {ignores = []} = {}) {
  return [
    {
      name: '@meimberg/ui/motion',
      files,
      ignores,
      plugins: {meimberg: plugin},
      rules: {'meimberg/no-raw-motion': 'error'},
    },
  ]
}

/**
 * Flat-config block for the colour rules: `no-raw-tone-text` reports the fill
 * colour of a tone as text colour (`text-success` instead of
 * `text-success-text`), `no-raw-strength` an opacity on a colour or a colour
 * value of its own in place of a role (`bg-primary/10` instead of
 * `state-soft tint-primary`).
 *
 *   ...colorRules(['src/**\/*.{ts,tsx}'], {ignores: ['src/legacy/**']})
 *
 * @param {string[]} files Globs of the files to check.
 * @param {{ignores?: string[]}} [options] Globs exempt from the rule.
 */
export function colorRules(files, {ignores = []} = {}) {
  return [
    {
      name: '@meimberg/ui/color',
      files,
      ignores,
      plugins: {meimberg: plugin},
      rules: {'meimberg/no-raw-tone-text': 'error', 'meimberg/no-raw-strength': 'error'},
    },
  ]
}

/**
 * Flat-config block for the scales of space, type and radius (`no-off-scale`) as an error.
 *
 *   ...scaleRules(['src/**\/*.{ts,tsx}'])
 */
export function scaleRules(files, {ignores = []} = {}) {
  return [
    {
      name: '@meimberg/ui/scale',
      files,
      ignores,
      plugins: {meimberg: plugin},
      rules: {'meimberg/no-off-scale': 'error'},
    },
  ]
}

/** The four rules of the list page, in the order of the zones they guard. */
const LIST_RULES = ['no-free-list-slots', 'intro-is-passive', 'collection-needs-list', 'toolbar-only-in-list']

/**
 * Flat-config block for the list rules and the number format rule, all as
 * errors: `no-free-list-slots`, `intro-is-passive`, `collection-needs-list`,
 * `toolbar-only-in-list`, `no-raw-number-format`.
 *
 *   ...listRules(['src/**\/*.{ts,tsx}'], {ignores: ['src/**\/*.test.tsx']})
 *
 * @param {string[]} files Globs of the app code to check.
 * @param {{ignores?: string[], sources?: string[]}} [options] `ignores`: globs
 *   exempt from the rules. `sources`: regular expressions for the module
 *   specifiers that count as the library (default `^@meimberg/ui$`).
 */
export function listRules(files, {ignores = [], sources} = {}) {
  const level = sources ? ['error', {sources}] : 'error'
  return [
    {
      name: '@meimberg/ui/list',
      files,
      ignores,
      plugins: {meimberg: plugin},
      rules: {
        ...Object.fromEntries(LIST_RULES.map(rule => [`meimberg/${rule}`, level])),
        'meimberg/no-raw-number-format': 'error',
      },
    },
  ]
}

/** The two rules of the containers that set the form of their entries (E-08). */
const ZONE_RULES = ['no-own-buttons-in-zones', 'no-badge-beside-chip-fields']

/**
 * Flat-config block for the zone rules, as errors: `no-own-buttons-in-zones`
 * and `no-badge-beside-chip-fields`.
 *
 *   ...zoneRules(['src/**\/*.{ts,tsx}'], {ignores: ['src/**\/*.test.tsx']})
 *
 * @param {string[]} files Globs of the app code to check.
 * @param {{ignores?: string[], sources?: string[]}} [options] `ignores`: globs
 *   exempt from the rules. `sources`: regular expressions for the module
 *   specifiers that count as the library (default `^@meimberg/ui$`).
 */
export function zoneRules(files, {ignores = [], sources} = {}) {
  const level = sources ? ['error', {sources}] : 'error'
  return [
    {
      name: '@meimberg/ui/zones',
      files,
      ignores,
      plugins: {meimberg: plugin},
      rules: Object.fromEntries(ZONE_RULES.map(rule => [`meimberg/${rule}`, level])),
    },
  ]
}

export const recommended = [
  {
    name: '@meimberg/ui/recommended',
    files: ['**/*.{ts,tsx}'],
    plugins: {meimberg: plugin},
    rules: {
      'no-restricted-imports': [
        'error',
        {paths: restrictedImportPaths, patterns: restrictedImportPatterns},
      ],
      'no-restricted-syntax': ['error', ...restrictedSyntax],
      'meimberg/no-raw-motion': 'warn',
      'meimberg/no-raw-tone-text': 'warn',
      'meimberg/no-raw-strength': 'warn',
      'meimberg/no-free-list-slots': 'warn',
      'meimberg/intro-is-passive': 'warn',
      'meimberg/collection-needs-list': 'warn',
      'meimberg/toolbar-only-in-list': 'warn',
      'meimberg/no-raw-number-format': 'warn',
      'meimberg/no-own-buttons-in-zones': 'warn',
      'meimberg/no-badge-beside-chip-fields': 'warn',
    },
  },
]

export default recommended
