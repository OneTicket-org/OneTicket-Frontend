# Pattern guidance

Use patterns to address a current need. These rules describe choices for the frontend and guide reviews.

- **SHOULD** [PAT-01] Name the problem a pattern solves before introducing it.
- **SHOULD** [PAT-02] Wait for repeated use before extracting a general abstraction. Keep external boundaries explicit.
- **SHOULD** [PAT-03] Prefer composition and functions to inheritance.
- **SHOULD** [PAT-05] Review each module for a single reason to change. Keep interfaces small and depend on boundaries for external systems.
- **SHOULD** [PAT-07] Use discriminated unions for mutually exclusive workflow states.
- **SHOULD** [PAT-11] Isolate external systems behind adapters. The demo adapter implements the same operation contract as the HTTP client.
- **SHOULD** [PAT-17] Centralise lifecycle transitions where the client owns them. Service responses remain authoritative for orders and holds.
- **SHOULD** [PAT-31] Keep wire models at the API boundary and map them when the UI needs a different shape.
- **SHOULD** [PAT-46] Keep one modular frontend while a single team owns its release.
- **SHOULD** [PAT-50] Pass state down through props and report user actions through callbacks.
- **SHOULD** [PAT-51] Separate rendering from workflow logic using feature hooks.
- **SHOULD** [PAT-52] Compose small UI components with deliberate input ownership.
- **SHOULD** [PAT-53] Wait for service confirmation for purchases, holds and other consequential changes.

## Applied choices

Checkout owns its workflow state and retry keys in `useCheckout`. The API client accepts the demo transport at the application composition root. The query layer owns cached responses and invalidation. The build checks feature boundaries.

Avoid adding repositories, factories or global stores around simple React functions. Introduce them when a concrete variation or lifecycle requires them.
