#!/usr/bin/env node
// meimberg-ui-codemod-colors — rewrites an app from HSL channel tokens
// (`--primary: 221 83% 53%` + `hsl(var(--primary))`) to full colour values
// (`--primary: hsl(221 83% 53%)` + `var(--primary)`), the token format of
// @meimberg/ui v4.
//
// Plain Node (ESM), no dependencies.

import {readFileSync, readdirSync, statSync, writeFileSync} from 'node:fs'
import path from 'node:path'
import {parseArgs} from 'node:util'
import {fileURLToPath} from 'node:url'

const USAGE = `Usage: meimberg-ui-codemod-colors [--dry] <file-or-directory>...

Rewrites, in .css/.ts/.tsx/.js/.jsx/.mjs/.mdx files:
  --token: 221 83% 53%;             ->  --token: hsl(221 83% 53%);
  --token: 0 0% 0% / 0.8;           ->  --token: hsl(0 0% 0% / 0.8);
  '--token': '221 83% 53%'          ->  '--token': 'hsl(221 83% 53%)'   (a token in a JS style object)
  hsl(var(--token))                  ->  var(--token)
  hsl(var(--token) / 0.4)            ->  color-mix(in srgb, var(--token) 40%, transparent)
  text-success, hover:text-primary/80 ->  text-success-text, hover:text-primary-text/80
                                         (primary, success, warning, info, destructive as a text colour)

Options:
  --dry       Report what would change, write nothing
  -h, --help  This help

A token name may contain template placeholders: hsl(var(--prio-\${n})) is rewritten too.

Not rewritten, but reported: every remaining hsl()/hsla() call that contains var() or a
template placeholder standing for more than the channels, such as
\`hsl(var(--primary) / \${alpha})\`, \`hsl(var(--x, 0 0% 50%))\` or \`hsl(\${tint} / .12)\`.
Pass a full colour there and mix it with color-mix().`

const EXTENSIONS = new Set(['.css', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.mdx'])
const SKIPPED_DIRS = new Set(['node_modules', '.next', '.git', 'dist', 'build', 'storybook-static'])

const NUMBER = String.raw`-?(?:\d+\.?\d*|\.\d+)`
const TRIPLE = String.raw`${NUMBER}(?:deg)?\s+${NUMBER}%\s+${NUMBER}%`
// A custom property whose whole value is an HSL channel triple.
const ALPHA = String.raw`(?:\s*\/\s*${NUMBER}%?)?`
const DECLARATION = new RegExp(String.raw`(--[\w-]+\s*:\s*)(${TRIPLE}${ALPHA})(\s*(?:!important\s*)?[;}])`, 'g')
// A token set in a JS style object: `'--tint': '221 83% 53%'`, either quote style.
const STYLE_ENTRY = new RegExp(String.raw`(['"]--[\w-]+['"]\s*:\s*)(['"])(${TRIPLE}${ALPHA})\2`, 'g')
// `--token` (the name may contain template placeholders, e.g. `--prio-${n}`) or a
// template placeholder that resolves to a whole token, e.g. `${token}`.
const TOKEN = String.raw`(?:--(?:[\w-]|\$\{[^}]+\})*|\$\{[^}]+\})`
const WRAPPED = new RegExp(String.raw`hsl\(\s*var\(\s*(${TOKEN})\s*\)\s*(?:\/\s*(${NUMBER}%?)\s*)?\)`, 'g')
const COLOR_CALL = /\bhsla?\(/g
// A state colour used as a text colour. `text-primary-foreground` and
// `text-primary-text` do not match: the name must end after the tone.
const TONE_TEXT = /(?<![\w-])text-(primary|success|warning|info|destructive)(?![\w-])/g

function toPercent(alpha) {
  const value = alpha.endsWith('%') ? Number(alpha.slice(0, -1)) : Number(alpha) * 100
  return `${Number(value.toFixed(4))}%`
}

/** Text of the call that opens at `open` (the index of its `(`), up to the matching `)`. */
function callBody(text, open) {
  let depth = 0
  for (let i = open; i < text.length; i++) {
    if (text[i] === '(') depth++
    else if (text[i] === ')' && --depth === 0) return text.slice(open + 1, i)
    else if (text[i] === '\n') break
  }
  return text.slice(open + 1, text.indexOf('\n', open) === -1 ? undefined : text.indexOf('\n', open))
}

/**
 * True when an hsl() call cannot be rewritten mechanically: it reads a custom
 * property, or a placeholder stands for fewer than the three channels.
 * `hsl(${hue} 60% 45%)` is a plain colour and passes.
 */
function needsManualChange(body) {
  if (body.includes('var(')) return true
  if (!body.includes('${')) return false
  const channels = body.replace(/\$\{[^}]*\}/g, 'X').split('/')[0].split(/[\s,]+/).filter(Boolean)
  return channels.length < 3
}

/** Inside a Tailwind arbitrary value (`border-[...]`) spaces are written as underscores. */
function isInArbitraryValue(text, index) {
  for (let i = index - 1; i >= 0; i--) {
    const char = text[i]
    if (char === '[') return true
    if (/[\s'"`\]]/.test(char)) return false
  }
  return false
}

/**
 * Rewrites one file's content.
 * @param {string} text
 * @returns {{text: string, declarations: number, usages: number, textClasses: number, leftovers: string[]}}
 */
export function transform(text) {
  let declarations = 0
  let usages = 0
  let textClasses = 0

  let next = text.replace(DECLARATION, (_match, head, triple, tail) => {
    declarations++
    return `${head}hsl(${triple})${tail}`
  })

  next = next.replace(STYLE_ENTRY, (_match, head, quote, value) => {
    declarations++
    return `${head}${quote}hsl(${value})${quote}`
  })

  next = next.replace(WRAPPED, (match, token, alpha, offset, whole) => {
    usages++
    if (alpha === undefined) return `var(${token})`
    const mixed = `color-mix(in srgb, var(${token}) ${toPercent(alpha)}, transparent)`
    return isInArbitraryValue(whole, offset) ? mixed.replaceAll(', ', ',').replaceAll(' ', '_') : mixed
  })

  next = next.replace(TONE_TEXT, (_match, tone) => {
    textClasses++
    return `text-${tone}-text`
  })

  const leftovers = []
  for (const match of next.matchAll(COLOR_CALL)) {
    const open = match.index + match[0].length - 1
    const body = callBody(next, open)
    if (!needsManualChange(body)) continue
    const line = next.slice(0, match.index).split('\n').length
    leftovers.push(`line ${line}: ${match[0]}${body}…`)
  }

  return {text: next, declarations, usages, textClasses, leftovers}
}

function* walk(target) {
  const stats = statSync(target)
  if (stats.isFile()) {
    if (EXTENSIONS.has(path.extname(target))) yield target
    return
  }
  for (const entry of readdirSync(target, {withFileTypes: true})) {
    if (entry.isDirectory()) {
      if (!SKIPPED_DIRS.has(entry.name)) yield* walk(path.join(target, entry.name))
    } else if (EXTENSIONS.has(path.extname(entry.name))) {
      yield path.join(target, entry.name)
    }
  }
}

function main() {
  const {values, positionals} = parseArgs({
    options: {dry: {type: 'boolean', default: false}, help: {type: 'boolean', short: 'h', default: false}},
    allowPositionals: true,
  })
  if (values.help || positionals.length === 0) {
    console.log(USAGE)
    process.exit(values.help ? 0 : 1)
  }

  let files = 0
  let declarations = 0
  let usages = 0
  let textClasses = 0
  const leftovers = []

  for (const target of positionals) {
    for (const file of walk(target)) {
      const source = readFileSync(file, 'utf8')
      const result = transform(source)
      for (const leftover of result.leftovers) leftovers.push(`${file}: ${leftover}`)
      if (result.text === source) continue
      files++
      declarations += result.declarations
      usages += result.usages
      textClasses += result.textClasses
      if (!values.dry) writeFileSync(file, result.text)
    }
  }

  const verb = values.dry ? 'would change' : 'changed'
  console.log(
    `[codemod-colors] ${verb} ${files} file(s): ${declarations} token declaration(s), ${usages} usage(s), ${textClasses} text colour class(es).`,
  )
  if (leftovers.length > 0) {
    console.log(`[codemod-colors] ${leftovers.length} place(s) need a manual change (hsl() that reads a custom property or a runtime value):`)
    for (const leftover of leftovers) console.log(`  ${leftover}`)
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
