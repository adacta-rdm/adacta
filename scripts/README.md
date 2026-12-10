# Scripts

## Commands

`cli.ts` runs the commands of the project. Each package script names one
command. For example, `bun run seed:load pilot` runs
`bun scripts/cli.ts seed:load pilot`.

- `cli.ts` checks the arguments, then gives the work to the selected runtime. A
  command therefore fails the same way in each runtime. See
  [runtimes/README.md](../runtimes/README.md).
- `migrations:baseline` and `init:dev` are the exceptions. They do the same work
  in each runtime, so `cli.ts` runs them itself.

## Directories

- `helpers/` has the modules that `cli.ts` and the runtimes share.
- `pid-symbols/` has the SVGO configuration for the P&ID symbols.
