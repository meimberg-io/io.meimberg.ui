import {RuleTester} from 'eslint'
import {describe, it} from 'vitest'
import {plugin} from './index.mjs'

RuleTester.describe = describe
RuleTester.it = it

const tester = new RuleTester({
  languageOptions: {ecmaVersion: 2022, sourceType: 'module', parserOptions: {ecmaFeatures: {jsx: true}}},
})

const tsx = code => ({code, filename: 'src/components/Total.tsx'})
const raw = call => ({messageId: 'raw', data: {call}})

tester.run('no-raw-number-format', plugin.rules['no-raw-number-format'], {
  valid: [
    tsx(`import {formatCurrency, formatNumber} from '@meimberg/ui'
export default ({value, locale}) => <span>{formatNumber(value, {locale})} / {formatCurrency(value, {locale, currency: 'EUR'})}</span>`),
    // Not told apart from a date without types.
    tsx(`export default ({value, date}) => <span>{value.toLocaleString('de-DE')} {date.toLocaleString()}</span>`),
    // Other Intl formats and other members of the same name.
    tsx(`const dates = new Intl.DateTimeFormat('de-DE')\nconst plural = new Intl.PluralRules('de-DE')`),
    tsx(`const format = formats.NumberFormat\nconst digits = options.toFixed`),
    tsx(`const rounded = Math.round(value * 100) / 100`),
    // Files that are no components: the format helpers themselves live there.
    {code: `export const format = new Intl.NumberFormat('de-DE')\nexport const fixed = value => value.toFixed(2)`, filename: 'src/lib/format.ts'},
    {code: `export const fixed = value => value.toFixed(2)`, filename: 'scripts/report.mjs'},
  ],
  invalid: [
    {...tsx(`export default ({hours}) => <span>{hours.toFixed(1)} h</span>`), errors: [raw('.toFixed()')]},
    {...tsx(`export default ({share}) => <span>{(share * 100).toFixed(0)} %</span>`), errors: [raw('.toFixed()')]},
    {...tsx(`const label = value?.toFixed(2)\nconst other = value['toFixed'](2)`), errors: [raw('.toFixed()'), raw('.toFixed()')]},
    {
      ...tsx(`const euro = new Intl.NumberFormat('de-DE', {style: 'currency', currency: 'EUR'})
export default ({value}) => <span>{euro.format(value)}</span>`),
      errors: [raw('new Intl.NumberFormat()')],
    },
    {...tsx(`const text = Intl.NumberFormat('de-DE').format(value)`), errors: [raw('Intl.NumberFormat()')]},
    {
      ...tsx(`export default ({values}) => <path d={values.map((v, i) => \`L \${i} \${v.toFixed(1)}\`).join(' ')} />`),
      errors: [raw('.toFixed()')],
    },
    {code: `export default ({value}) => <b>{value.toFixed(2)}</b>`, filename: 'src/Legacy.jsx', errors: [raw('.toFixed()')]},
  ],
})
