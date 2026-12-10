# Logger

`Logger` writes one JSON object per line to a stream. The Bun runtime writes to
stdout. Each line has an uppercase `level`, a Unix time in milliseconds
(`time`), and a message (`msg`). `bind()` returns a new logger that adds its
fields to each line.

```ts
const requestLogger = logger.bind({ requestId: crypto.randomUUID() });
requestLogger
	.bind({ event: "request_completed", status: 200 })
	.info("Request completed");
```

## Levels

`ADACTA_LOG_LEVEL` sets the lowest level that is written. The default is `info`.
For example, `warn` writes warnings and errors.

| Level    | Use                                                  |
| -------- | ---------------------------------------------------- |
| `silent` | Write nothing, for example in an isolated test       |
| `fatal`  | A failure that stops the process                     |
| `error`  | An unexpected failure that needs investigation       |
| `warn`   | The operation continues, but something needs a check |
| `info`   | The start or end of a routine operation              |
| `debug`  | A decision, to find the cause of a problem           |
| `trace`  | Detailed steps, to find the cause of a problem       |

## Events and fields

- An `event` is a stable name in lowercase with underscores. It names the
  subject, the operation, and the result, for example `request_completed`.
- `msg` gives a short explanation. Values for filters go into their own fields.
  Identifiers do not go into event names.
- `app/middleware/requestLogging.ts` gives each request a new UUID as
  `requestId`. It ignores request ID headers from the client.
- `request_completed` (`info`) has `requestId`, `method`, `path`, `status`,
  `durationMs`, and `userId`. `userId` is `null` if nobody is signed in.
- `request_failed` (`error`) has `requestId`, the error message in `msg`, and
  `stack`. A redirect or a response that a loader throws writes no line.
- Static files that `runtimes/bun/server.ts` serves directly are not logged.

## Privacy

- Log only the path of a URL. Query strings can contain recovery tokens.
- Do not log passwords, cookies, session tokens, or request bodies.
- An error message can contain sensitive input. Check it before you log it.
