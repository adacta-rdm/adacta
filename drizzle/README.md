# `drizzle`

The database layer: the table definitions in `schema/`, the generated migration
baseline in `migrations/`, and the drizzle-kit configuration.

## Schema changes

- All tables are in one SQLite database with one migration history.
- There is only one migration, the baseline. Do not add incremental
  migrations. Do not edit the generated SQL or the snapshot.
- After a schema change, run `bun run migrations:baseline`, then
  `bun run format`, then `bun run seed:load demo`.
- The baseline always uses the directory `19861014000000_baseline` and the same
  snapshot identifier. Git therefore shows only the schema changes.
- A new `NOT NULL` column needs no default and no backfill. `seed:load` deletes
  the local data and loads it again.
- The baseline inserts the fixed lists in `app/lib/quantities.ts` and
  `app/lib/PID.ts`. A change to these lists also needs a new baseline.

## Slugs

`Rig.slug` and `Equipment.slug` give the URLs `/inventory/rigs/<slug>` and
`/inventory/equipment/<slug>`.

- Each slug is required, not empty, and unique in its table. A rig and an
  equipment unit can have the same slug.
- An archived row keeps its slug.
- A writer chooses a candidate slug and inserts it. If the database reports a
  collision, the writer tries the next candidate. A list of existing slugs only
  helps to choose candidates.

## Archive checks

- Routes check the archive state before they save diagrams, notes, or
  datasets.
- Archive and restore updates contain their conditions in the same SQL
  statement. For example, equipment in an active rig cannot be archived.
- A request can archive an item after another request checked it. The other
  save then completes. We accept this race.
- Related writes use one atomic batch. If one statement fails, the full batch
  is rolled back.

## PROV labels

Some table comments end with a line such as `PROV: prov:Entity.`. The line
names the matching term of PROV, the W3C model for the origin of data. Only
tables with evidence or results have the line.

## Foreign keys

Foreign keys are on for each connection. A migration that rebuilds a table
therefore needs `PRAGMA defer_foreign_keys`.

- SQLite cannot change the type or the constraints of a column. drizzle-kit
  creates a new table, copies the rows, and drops the old table.
- During the copy, SQLite checks the rows against the old table.
- `PRAGMA foreign_keys` has no effect in a transaction, and the migrator runs
  each migration in one. `PRAGMA defer_foreign_keys` moves the checks to the
  commit.
