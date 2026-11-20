# Bun runtime

This runtime runs Adacta on Bun with one SQLite file and a directory of stored
files. See [../README.md](../README.md) for the contract.

## Data

| Data         | Default location           |
| ------------ | -------------------------- |
| Database     | `.adacta/db/adacta.sqlite` |
| File storage | `.adacta/storage/`         |
| Tests        | a new temporary directory  |
| Browser test | `.adacta/e2e/`             |

## Settings

| Variable             | Meaning                                                              |
| -------------------- | -------------------------------------------------------------------- |
| `ADACTA_DB_DIR`      | Directory that holds adacta.sqlite. Defaults to `.adacta/db`         |
| `ADACTA_STORAGE_DIR` | Directory that holds the stored files. Defaults to `.adacta/storage` |
| `PORT`               | Port for `bun run start`. Defaults to 3000                           |

## Image

Build the image from the project root:

```sh
docker build -f runtimes/bun/Dockerfile .
```

The image runs `bun run start`, so it applies pending migrations before it
serves the build.
