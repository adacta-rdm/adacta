# Browser tests

The browser tests use [Playwright](https://playwright.dev) to run user tasks in
Chromium.

## Scope

- Keep this suite small. Test important and stable user tasks that need a
  browser, for example signing in or creating a sample batch.
- A browser test shows that the task completes. Smaller tests check the
  detailed rules.
- Do not test unfinished screens, visual design, responsive layouts, wording,
  list order or counts, or single validation messages.

## Running the tests

```bash
bun x playwright install chromium   # once
bun run test:e2e
bun run test:e2e:ui
bun x playwright show-report
```

- `server.ts` deletes the data of the last run, loads the `demo` preset,
  builds the app, and starts the production server on port 5273. This data is
  separate from the development data. For example, the Bun runtime uses
  `.adacta/e2e/`.
- The tests use a production build. The development server reloads all open
  pages when it prepares a new dependency, and that can stop a test at any
  step.
- During test development, start the server once and use it for several runs.
  Restart it after a change to the app, because the build does not follow the
  source files:

```bash
bun run start:e2e
PLAYWRIGHT_REUSE_SERVER=1 bun x playwright test
```

- Global setup signs in and saves the browser state. Each test starts with that
  state, except the login test.
- The test server sends email to a local SMTP sink on port 10253, with an inbox
  on port 10254. It never sends email to real recipients.

## Writing a test

- Put the test in `journeys/<area>.e2e.ts`. Import `test` and `expect` from
  `../fixtures`.
- Get seed records by their file name from `../seed-data`. Do not copy seed
  values into a test. Give each new record a unique name.
- Check the URL and one stable result that the user can see. Use an API
  response only if the result is not visible.
- Each test is independent and does one task. Tests run in parallel on the
  same data.
- Find elements by role, label, or accessible name. Use `input[name]` only for
  a generated field without a label. Do not use CSS structure, XPath,
  `waitForTimeout`, `first`, `nth`, or `data-testid`. If no accessible locator
  exists, fix the accessibility problem in the app first.
- Keep locators in the test file. Do not make a page-object library.
- Get dynamic addresses from real links. Do not build database identifiers.

## Failures

- Fix every failure before the merge. Fix the app, update the test for an
  intended change, or delete a test whose task no longer exists.
- Retries are off. A second run that passes does not cancel the first failure.
- Use `test.fixme` only for a known defect. Its comment gives the cause and the
  issue.
- CI keeps the report, traces, screenshots, and videos for seven days.
