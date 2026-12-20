// @meimberg/ui — ESLint (PUL-462 AK 6).
//
// Kern: die DOMAIN-GRENZE. Das DS-Package muss domain-frei bleiben — kein
// Import aus dem App-Baum (`@/*`) und kein relativer Ausbruch nach `app/src`.
// Da das Package keinen `@/`-Alias kennt, würden solche Importe ohnehin nicht
// auflösen (tsc fängt es); diese Regel macht die Grenze explizit + gibt eine
// klare Meldung. Ergänzend die shadcn-Relaxations (Primitives sind as-is aus
// Upstream portiert, analog zum `src/components/ui/**`-Block der App-Config).
import tseslint from 'typescript-eslint'
import reactHooks from 'eslint-plugin-react-hooks'
import {colorRules, listRules, motionRules, plugin as meimberg, scaleRules, zoneRules} from './eslint/index.mjs'

const domainBoundary = [
  {
    group: ['@/*', '@/**'],
    message:
      'PUL-462 (AK 6): @meimberg/ui ist domain-frei — kein Import aus dem App-Baum (`@/*`). Package-relative Pfade nutzen oder @meimberg/ui/tokens.',
  },
  {
    group: ['**/app/src/**', '**/app/src/*'],
    message: 'PUL-462 (AK 6): kein Import aus dem App-Baum (app/src) ins DS-Package.',
  },
]

// PUL-397/PUL-462: shadcn-<Calendar> ist ein Vendor-Primitive — Konsumenten
// nutzen `<DatePicker>` (atoms/). Nur die Wrapper dürfen das rohe Primitive
// importieren (Override unten).
const calendarPrimitive = {
  group: ['**/ui/calendar'],
  message:
    'PUL-397/PUL-464: `ui/calendar` ist ein Vendor-Primitive — nutze `<DatePicker>` (atoms/). Whitelist: atoms/DatePicker.tsx, atoms/DateRangePicker.tsx.',
}

const nextFramework = {
  regex: '^next(/|$)',
  message:
    '@meimberg/ui does not depend on Next.js: only the adapter in `src/next/` (`@meimberg/ui/next`) imports from `next` or `next/*`. Take paths and links as props instead.',
}

export default tseslint.config(
  {ignores: ['storybook-static/**', 'examples/**']},
  ...tseslint.configs.recommended,
  // React-Hooks-Regeln (recommended) — die Primitives sind Client-Components;
  // exhaustive-deps & Co. gelten hier genauso wie in der App (PUL-462 Schritt 6).
  reactHooks.configs.flat['recommended-latest'],
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {patterns: [...domainBoundary, calendarPrimitive]}],
      // shadcn-Primitives (as-is portiert) — Relaxations analog App-Config.
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/purity': 'off',
      'react-hooks/exhaustive-deps': 'warn',
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': 'warn',
      '@typescript-eslint/no-empty-object-type': 'off',
    },
  },
  // Motion roles instead of raw timings (see src/tokens/motion.css).
  ...motionRules(['src/**/*.{ts,tsx}']),
  // Tones as text colour use `--<tone>-text` (see src/tokens/brand.css).
  ...colorRules(['src/**/*.{ts,tsx}']),
  // Space, type and radius on the scales of docs/gestaltung.md.
  ...scaleRules(['src/**/*.{ts,tsx}']),
  // Numbers have one format (R-14). `src/lib/format.ts` is the one place that
  // constructs `Intl.NumberFormat`; the rule looks at component files only.
  {
    files: ['src/**/*.tsx'],
    plugins: {meimberg},
    rules: {'meimberg/no-raw-number-format': 'error'},
  },
  // The examples are written like app code and pass the list and zone rules
  // for apps. They import the library by relative path, so a relative import
  // counts as the library there.
  ...listRules(['src/examples/**'], {sources: ['^@meimberg/ui$', '^\\.{1,2}/']}),
  ...zoneRules(['src/examples/**'], {sources: ['^@meimberg/ui$', '^\\.{1,2}/']}),
  // ESLint does not merge rule options: every block below declares the whole
  // list for its files, and a later block wins over an earlier one.
  //
  // The package source stays free of Next.js; `src/next/**` is the adapter and
  // keeps the list of the block above.
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/next/**'],
    rules: {
      'no-restricted-imports': ['error', {patterns: [...domainBoundary, calendarPrimitive, nextFramework]}],
    },
  },
  // PUL-397/PUL-464: Whitelist — der Date-Wrapper darf sein Vendor-Primitive
  // importieren.
  {
    files: ['src/atoms/DatePicker.tsx', 'src/atoms/DateRangePicker.tsx'],
    rules: {
      'no-restricted-imports': ['error', {patterns: [...domainBoundary, nextFramework]}],
    },
  },
)
