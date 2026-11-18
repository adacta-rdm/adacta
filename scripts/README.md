# Scripts

`cli.ts` runs the commands of the project. Each package script names one
command. For example, `bun run seed:load pilot` runs
`bun scripts/cli.ts seed:load pilot`. `cli.ts` checks the arguments of the
command and hands the work to the selected runtime, see
[`runtimes/README.md`](../runtimes/README.md). A command therefore fails the
same way in every runtime.

`migrations:baseline` and `init:dev` are the exceptions. Their work is the
same for every runtime, so `cli.ts` runs them itself.
`migrations:baseline` rebuilds the migration baseline from the schema.
`init:dev` creates the development `.env` in the current directory.

`helpers/` holds the modules that `cli.ts` and the runtimes share.
`pid-symbols/` holds the SVGO configuration for the P&ID symbol sources.

`usersAdmin.ts` implements administrator provisioning and role changes for each runtime.
