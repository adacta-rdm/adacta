# Lint rules

`adacta.ts` is an oxlint plugin with the rules of this codebase.
`oxlint.config.ts` loads it through `jsPlugins` and turns on each rule.
`bun run lint` then reports a break of a rule at its line.

A rule here checks the shape of one file. A rule that compares several files
cannot see them from one file. It is written as a test instead. The `overrides`
in `oxlint.config.ts` state which paths a rule skips.

A rule has the format of an ESLint rule. Its `create` function returns
handlers for kinds of syntax nodes, such as `VariableDeclarator`. A handler
reports a node with `context.report`. oxlint marks plugins as alpha. Therefore
an update of oxlint can change this interface.

Each rule is tested in `rules/__tests__/`, in a file named after the rule.
`testUtils/lint.ts` writes code samples to a temporary directory and lints them
with one rule and its overrides. The oxlint `RuleTester` refuses to run under
Bun. Therefore the tests run oxlint itself.

## One value export per file

`adacta/one-export` allows at most one value export. Each exported function,
class, enum, variable binding, default export, and name in `export { a, b }`
counts. Re-exports count too. `export * as name from "./module"` counts as one.
`export * from "./module"` is reported because its number of exports is unknown.
Type aliases, interfaces, and exports marked with `type` do not count.

A real exception uses an oxlint disable comment with a reason. For example:

```ts
/* oxlint-disable adacta/one-export -- This module implements a framework contract that requires both names. */
```

Keep the reason specific to the file.

No directory turns this rule on at present.

## Modules in `app/lib`

Every child of `app/lib/` is a module. A module is a file or a directory.
`oxlint.config.ts` turns on four rules for this directory:

- `unicorn/filename-case` requires kebab-case file names, and
  `arch/lib-modules.arch.test.ts` requires the same of directories.
- `adacta/no-single-export` reports a file directly in `app/lib/` with one
  value export. A file inside a directory module may have one.
- `adacta/no-re-export` reports a file that passes on values from another file.
  Callers import from the file that defines the value.
- `max-lines` reports a file with more than 300 lines of code. Such a file is
  split, for example into a directory module.
