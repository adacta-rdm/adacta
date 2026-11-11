# Logger

`Logger` writes one JSON object per line to its configured stream. The Bun
runtime writes to stdout. Each object has an uppercase `level`, a Unix time in
milliseconds (`time`), and a message (`msg`). `bind()` returns a new logger
whose fields are added to every line. The original logger keeps its fields.

```ts
const requestLogger = logger.bind({ requestId: crypto.randomUUID() });
requestLogger.bind({ event: "request_completed", status: 200 }).info("Request completed");
```

## Levels

`ADACTA_LOG_LEVEL` sets the Bun logger's threshold. It defaults to `info`.
A threshold includes the more severe levels. For example, `warn` includes
warnings and errors. Names are case-insensitive.

| Level    | Use                                                                                                                | Example                                          |
| -------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------ |
| `silent` | Suppress all lines.                                                                                                | An isolated test runs without log output.        |
| `fatal`  | Reserve for a failure that stops the process. No writer exists yet; this threshold suppresses the current writers. | A future startup check cannot open the database. |
| `error`  | An operation failed unexpectedly and needs investigation.                                                          | A loader throws an error.                        |
| `warn`   | An operation continues with a condition that may need attention.                                                   | A retry succeeds after a temporary failure.      |
| `info`   | Record routine operation boundaries.                                                                               | A request completes with status 200 or 404.      |
| `debug`  | Explain a decision while diagnosing a problem.                                                                     | A parser selects a particular file format.       |
| `trace`  | Follow detailed steps during diagnosis.                                                                            | A parser advances to the next section.           |

The examples for levels other than request completion and unexpected errors
are guidance for later callers. They do not add log lines to the application.

## Events and fields

An `event` is a stable lowercase name with words separated by underscores.
Name the subject, operation, and result. For example,
`sample_slug_allocation_failed` means that allocating a sample slug failed.
Use `msg` for a short explanation. Put values needed for filtering in separate
fields. Keep identifiers out of event names.

The application writes these request events:

- `request_completed` at `info`: `requestId`, `method`, `path`, `status`,
  `durationMs`, and `userId`. `userId` is `null` when no user is signed in, for
  example on the sign-in page. The duration is rounded to whole milliseconds.
  It ends when the response is available; it does not include delivery of its
  body.
- `request_failed` at `error`: `requestId`, the error message in `msg`, and
  `stack`. It is written for the same errors that React Router's default
  writes with `console.error`. For example, a 404 for an unknown address is
  written with the message `No route matches URL "/missing"`. A response
  thrown during rendering is written as "Response with status 410". Other
  values are converted to a string. A value that is not an `Error` has a null
  stack. An aborted request writes no line. A redirect or a response thrown by
  a loader or action never reaches the handler and writes no line.

`app/middleware/requestLogging.ts` generates a UUID for every request after
container creation. It replaces the request container's logger with a bound
logger before authentication, loaders, and actions run. Incoming request ID
headers are ignored. Existing callers that resolve the logger from this
container receive the ID too. `app/entry.server.tsx` writes unexpected errors
through that logger.

Log only the pathname of a URL. Query strings can carry recovery tokens.
Do not log passwords, cookies, session tokens, or request bodies. Review error
messages before adding a caller because an exception can contain sensitive
input. Static files served directly by `runtimes/bun/server.ts` bypass the
request middleware.
