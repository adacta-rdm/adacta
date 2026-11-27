# Test utilities

This directory has the setup routines and the record helpers for tests.

## Setup routines

A test gets its services from a container that a routine in
`test-environment.ts` creates. Then each test starts the same way as the app.
Do not create a `ServiceContainer` yourself, also not for a service without
dependencies. Use the smallest routine that the test needs:

- `setupTestEnvironment()`: an empty database and empty file storage. No
  migrations have run.
- `setupEmptyTestDatabaseEnvironment()`: a migrated database with its fixed
  lookup rows.
- `setupEmptyTestStorageEnvironment()`: empty file storage, for tests of the
  storage itself.
- `setupTestUserEnvironment()`: a migrated database with one signed-in user.
- `setupTestRequestScope()`: the same, as the scope of one request.

Give environment variables as an argument. For example,
`setupEmptyTestDatabaseEnvironment({ ADACTA_URL: "not a url" })` tests an
incorrect setting.

If no routine fits, ask before you add a new one.

## Records

Create records with the `createTest…` helpers in `testRecords.ts`. Give them
only the values that are important for the case. Put helpers that several test
files use in this directory.
