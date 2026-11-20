# Route components

This directory has UI parts that come from route files. They make the route
files shorter.

## Rules

- A component here can use React Router hooks and the types of its route.
- It does not access databases, service containers, requests, or server
  contexts.

## URL state

`useUrlState` keeps state that changes only what a page shows, for example a
selection, in the query of the URL. A test makes sure that no other code
changes the query with the setter of `useSearchParams`.
