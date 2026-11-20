# Request tests

A request test calls the loader or the action of a route, as one request does.

- Start with `setupTestRequestScope()`. Create records with the `createTest…`
  helpers. See [app/testUtils/](../../testUtils/README.md).
- Call the route with `testRoute(scope, route, params)`.
- After an action, check its result through the loader of the page that shows
  it. Read the database directly only for results that no page shows.
