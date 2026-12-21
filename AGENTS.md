# OneTicket Frontend

## Project guidance

Read [frontend constraints](docs/constraints/frontend.md) and [pattern guidance](docs/constraints/patterns.md) before changing architecture or introducing abstractions.

- Write code, comments and documentation in English.
- Organise changes by feature. Keep views focused on rendering and delegate workflows to hooks.
- Keep HTTP access in the API client and query layer. Use the existing query hooks for server state.
- Keep feature internals independent. Shared modules must not import feature or demo modules.
- Prefer composition and plain functions. Introduce a pattern when a concrete need justifies it.
- Keep the demo adapter aligned with the documented contracts. Add tests for changed behaviour.

## Verification

Run `npm test` and `npm run build` from the repository root. The build checks dependency boundaries and TypeScript before bundling.

Use demo mode for local development. Live integration depends on the gateway and the current service contracts.
