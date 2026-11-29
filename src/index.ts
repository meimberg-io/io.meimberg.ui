// @meimberg/ui — Root-Barrel.
//
// Layers (E-07): tokens/ (CSS only, @meimberg/ui/tokens) · layout/ (arrangement
// without controls) · particles/ (the material of atoms: icons, text, dots,
// spinner, key caps) · atoms/ (built from particles and vendor parts) ·
// molecules/ (compose atoms) · organisms/ (compose molecules) · templates/
// (frame and page types). Vendor primitives live in ui/ (subpath
// @meimberg/ui/ui/*).
//
// Die Exporte sind nach Bereichen in `./exports/*` gebündelt; neue
// Komponenten tragen sich im Barrel ihres Bereichs ein, nicht hier.
//
// Lucide-Icons sind bewusst NICHT hier, sondern im separaten Barrel
// `@meimberg/ui/icons` (Namens-Kollisionen: Pill/Tag/Donut).
// Heavy bundles (markdown-editor and RichTextField load TipTap) are not here,
// only on their subpaths; `index.test.ts` checks the module graph for it.
export * from './exports/core'
export * from './exports/selects'
export * from './exports/badges'
export * from './exports/forms'
export * from './exports/layout'
