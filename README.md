# Adacta

A research data management system for experimental science, built for the
[NFDI4Cat](https://nfdi4cat.org) project.

> This file is for developers. It describes how to run and develop Adacta
> locally. It is not an end-user guide.

Read [CONTRIBUTING.md](CONTRIBUTING.md) before you change the code or the
documentation.

## Prerequisites

[Bun](https://bun.sh/) 1.3 or later.

## Quick start

```bash
bun install
bun run init:dev
bun run seed:load demo
bun run dev
```

- `init:dev` creates the file `.env` for development. If `.env` exists, the
  command does not change it. Do not use this `.env` for a deployment.
- Open <http://localhost:5173>. The development server signs in the user
  `dev@adacta.test`, an administrator. If `.env` does not set
  `ADACTA_DEV_USER`, sign in with the password `password`.
- `seed:load <preset>` deletes the local data and loads the named preset.
  For example, run `bun run seed:load demo`. Use it when the local data is in
  an unclear state. It stops with an error when `NODE_ENV` is `production`.
  See [seed/README.md](seed/README.md).
- `bun run dev` and `bun run start` apply pending migrations before the server
  starts. For schema changes, see [drizzle/README.md](drizzle/README.md).

## Commands

| Command                       | What it does                                                          |
| ----------------------------- | --------------------------------------------------------------------- |
| `bun run init:dev`            | Create the development `.env` if it does not exist                    |
| `bun run dev`                 | Migrate, then start the development server on <http://localhost:5173> |
| `bun run build`               | Build the client and server bundles into `build/`                     |
| `bun run build:tsrc`          | Generate runtime validators from the TypeScript declarations          |
| `bun run start`               | Migrate, then serve a build                                           |
| `bun run migrations:baseline` | Rebuild the migration baseline from the schema                        |
| `bun run migrations:apply`    | Apply pending SQL migrations                                          |
| `bun run seed:load <preset>`  | Delete the local data and load the named preset                       |
| `bun run precommit`           | Type check, lint, format, then run the tests. Repairs what it can     |
| `bun run test`                | Run the tests, including the architecture tests                       |
| `bun run test:e2e`            | Run the browser tests. See [e2e/README.md](e2e/README.md)             |
| `bun run test:e2e:ui`         | Open the interactive Playwright test runner                           |
| `bun run typecheck`           | Generate route types and runtime validators, then run `tsc`           |
| `bun run lint`                | Run oxlint                                                            |
| `bun run arch:off`            | Show the findings of the checks that are switched off                 |
| `bun run format`              | Format with oxfmt                                                     |
| `bun run format:check`        | Report formatting problems without changing files                     |

The commands run on the runtime that `tsconfig.json` selects. The runtime also
decides where the database and the file storage are kept. See
[runtimes/README.md](runtimes/README.md).

## Application version

Open `/version` without signing in. It shows the Git commit and the UTC build
time. The suffix ` (modified)` means that tracked or untracked files had
changes when the Vite configuration loaded.

## Environment variables

Bun reads the `.env` file in the project root. Each runtime adds its own
variables, for example [runtimes/bun/README.md](runtimes/bun/README.md).

| Variable             | Meaning                                                                         |
| -------------------- | ------------------------------------------------------------------------------- |
| `ADACTA_URL`         | Address the application is reached at. Defaults to `http://localhost:5173`      |
| `ADACTA_AUTH_SECRET` | Secret for signing cookies and tokens. Required when `NODE_ENV` is `production` |
| `ADACTA_DEV_USER`    | Email address of an existing user to sign in as. Ignored in `production`        |
| `ADACTA_LOG_LEVEL`   | One of silent, fatal, error, warn, info, debug, trace. Defaults to `info`       |

For the log format, see [lib/logger/README.md](lib/logger/README.md).

## Accounts

Accounts are only by invitation. Administrators invite users from **Users**.
For a new deployment, create the first administrator in a server terminal. The
command asks for the password and does not show it.

```bash
bun run users:admin create --email admin@example.org --name "Lab Administrator"
bun run users:admin role --email researcher@example.org --role admin
```

The last administrator cannot be demoted.

### Email

Invitations and password recovery send email over SMTP. They use `ADACTA_URL`
for their links, not the host of the request.

| Variable                  | Purpose / default                                       |
| ------------------------- | ------------------------------------------------------- |
| `ADACTA_SMTP_HOST`        | Required SMTP hostname                                  |
| `ADACTA_MAIL_FROM`        | Required sender, e.g. `Adacta <noreply@example.org>`    |
| `ADACTA_SMTP_PORT`        | `587`                                                   |
| `ADACTA_SMTP_SECURE`      | Implicit TLS; defaults to true on port `465`            |
| `ADACTA_SMTP_REQUIRE_TLS` | Require STARTTLS; defaults to true without implicit TLS |
| `ADACTA_SMTP_USER`        | Optional SMTP username                                  |
| `ADACTA_SMTP_PASSWORD`    | Optional SMTP password; required when a username is set |

- The server checks the SMTP settings only when it sends. A failed invitation
  keeps the user, so an administrator can fix the settings and send again.
- Set `ADACTA_SMTP_REQUIRE_TLS=false` only if the relay does not support
  STARTTLS.
- For Cloudflare Email Service, use `smtp.mx.cloudflare.net`, port `465`,
  `ADACTA_SMTP_SECURE=true`, the username `api_token`, and an API token with
  the Email Sending permission as the password.

## Funding and support

Adacta was developed as part of the [NFDI4Cat](https://nfdi4cat.org) project.
[omegadot](https://www.omegadot.software) provided further support. Its work on
Adacta was funded by the German Federal Ministry of Research, Technology and
Space (BMFTR).
