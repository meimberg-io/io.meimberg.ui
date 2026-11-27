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
  hsl(var(--token))                  ->  var(--token)
  hsl(var(--token) / 0.4)            ->  color-mix(in srgb, var(--token) 40%, transparent)

Options:
  --dry       Report what would change, write nothing
  -h, --help  This help

Not rewritten, but reported: hsl() calls built from a runtime value, such as
\`hsl(\${tint} / .12)\`. Pass a full colour there and mix it with color-mix().`

const EXTENSIONS = new Set(['.css', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.mdx'])
const SKIPPED_DIRS = new Set(['node_modules', '.next', '.git', 'dist', 'build', 'storybook-static'])

const NUMBER = String.raw`-?(?:\d+\.?\d*|\.\d+)`
const TRIPLE = String.raw`${NUMBER}(?:deg)?\s+${NUMBER}%\s+${NUMBER}%`
// A custom property whose whole value is an HSL channel triple.
const DECLARATION = new RegExp(String.raw`(--[\w-]+\s*:\s*)(${TRIPLE})(\s*(?:!important\s*)?[;}])`, 'g')
// `--token` or a template placeholder that resolves to one, e.g. `${token}`.
const TOKEN = String.raw`(?:--[\w-]+|\$\{[^}]+\})`
const WRAPPED = new RegExp(String.raw`hsl\(\s*var\(\s*(${TOKEN})\s*\)\s*(?:\/\s*(${NUMBER}%?)\s*)?\)`, 'g')
// `hsl(${tint} / .12)` or `hsl(${channels})`: the placeholder stands for all three channels.
const RUNTIME = /hsl\(\s*\$\{[^}]+\}\s*(?=[/)])/g

function toPercent(alpha) {
  const value = alpha.endsWith('%') ? Number(alpha.slice(0, -1)) : Number(alpha) * 100
  return `${Number(value.toFixed(4))}%`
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
 * @returns {{text: string, declarations: number, usages: number, leftovers: string[]}}
 */
export function transform(text) {
  let declarations = 0
  let usages = 0

  let next = text.replace(DECLARATION, (_match, head, triple, tail) => {
    declarations++
    return `${head}hsl(${triple})${tail}`
  })

  next = next.replace(WRAPPED, (match, token, alpha, offset, whole) => {
    usages++
    if (alpha === undefined) return `var(${token})`
    const mixed = `color-mix(in srgb, var(${token}) ${toPercent(alpha)}, transparent)`
    return isInArbitraryValue(whole, offset) ? mixed.replaceAll(', ', ',').replaceAll(' ', '_') : mixed
  })

  const leftovers = [...next.matchAll(RUNTIME)].map(match => {
    const line = next.slice(0, match.index).split('\n').length
    return `line ${line}: ${match[0]}…`
  })

  return {text: next, declarations, usages, leftovers}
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
      if (!values.dry) writeFileSync(file, result.text)
    }
  }

  const verb = values.dry ? 'would change' : 'changed'
  console.log(`[codemod-colors] ${verb} ${files} file(s): ${declarations} token declaration(s), ${usages} usage(s).`)
  if (leftovers.length > 0) {
    console.log(`[codemod-colors] ${leftovers.length} place(s) need a manual change (hsl() built from a runtime value):`)
    for (const leftover of leftovers) console.log(`  ${leftover}`)
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
