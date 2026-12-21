# Frontend constraints

These rules adapt the frontend guidance to the OneTicket browser application. **MUST** marks a repository requirement. **SHOULD** marks the preferred approach when applicable. **TODO** records an open decision.

## Structure and state

- **SHOULD** [FE-01] Keep views focused on rendering and user events. Hooks coordinate workflows. The API client owns HTTP access.
- **SHOULD** [FE-02] Use client validation for immediate feedback. The services remain authoritative for business rules.
- **MUST** [FE-03] Organise code by feature under `src/features`. Features must not import each other's internals. Shared modules must not depend on features or the demo adapter.
- **SHOULD** [FE-04] Keep form state local, shareable filters and cursors in the URL, and server state in the query cache.
- **MUST** [FE-05] Use the shared query layer for server state and invalidate queries after successful writes.
- **SHOULD** [FE-06] Represent multi-step workflows with explicit states. Checkout uses a discriminated union for idle, submitting, releasing and failed states.
- **MUST** [FE-07] Provide loading, empty and error states for asynchronous views. Retain cached data during refresh when available. Contain rendering failures at the route boundary.
- **SHOULD** [FE-08] Give pages and detail views reloadable URLs. Unknown routes show a not-found page.

## Forms and API contracts

- **SHOULD** [FE-11] Validate inputs for immediate feedback and display service validation errors.
- **SHOULD** [FE-12] Disable submission while a request is pending. Reuse an idempotency key for retries of the same action where the contract supports it.
- **SHOULD** [FE-13] Preserve input after a failed submission. Warn before discarding an unfinished workflow.
- **SHOULD** [FE-15] Present useful messages for service failures and retain stable error codes for diagnosis.
- **SHOULD** [FE-16] Derive operation metadata from the versioned OpenAPI drafts. Regenerate it when contracts change and update typed view models as needed.
- **SHOULD** [FE-18] Format dates and currency for display. Use the venue time zone for event times.
- **SHOULD** [FE-20] Use entity tags for conditional reads and edits where the gateway supports them.

## Accessibility and delivery

- **SHOULD** [FE-27] Use semantic controls, visible focus, labels and keyboard-operable dialogs. Respect reduced motion.
- **SHOULD** [FE-28] Update page titles on navigation and restore focus after dialogs close.
- **SHOULD** [FE-32] Load the demo adapter on demand. Review bundle size as features grow.
- **SHOULD** [FE-35] Reuse shared visual tokens and UI primitives.
- **SHOULD** [FE-39] Test pure logic and workflows. Verify critical journeys through the UI.

## Decisions and open work

The application is a React SPA built with Vite and TypeScript. React Router owns navigation and TanStack Query owns the server-state cache. The build runs a dependency-boundary check and TypeScript compilation.

The OpenAPI catalogue is generated metadata for the operations workbench. Typed customer views still need review when the contracts change.

**TODO** Add automated accessibility checks and browser journey tests to CI. Define browser support and performance budgets with the project team. Evaluate localisation when supported languages are specified.

**TODO** Extend conditional reads and refresh policies when gateway behaviour is established. Review the remaining unsaved-form navigation cases in the operations workspace.
