# OneTicket Frontend

React, TypeScript and Vite application for discovering events, selecting seats, tracking orders and viewing tickets. The Operations workspace provides forms for the documented browser-facing API operations.

## Run locally

Use Node.js 22 or later.

```powershell
npm ci
npm run dev
```

Open the URL printed by Vite. Demo mode is enabled by default and stores sample data in the browser. Choose seats, create an order and use **Simulate payment** in the order details to issue demo tickets. **Operations** includes a reset action for demo data.

```powershell
npm test
npm run build
npm run preview
```

## Gateway integration

Copy `.env.example` to `.env.local` and set `VITE_DEMO_MODE=false`. Set `GATEWAY_URL` to the gateway origin used by Vite's development proxy. `VITE_API_BASE_URL` defaults to `/api/v1`. Restart Vite after changing environment values.

The default gateway origin is `http://localhost:8086`. Update it to match the actual deployment. A production deployment must serve the API at the configured base URL. The Nginx image serves static files and does not provide a gateway.

The application handles timeouts, unavailable services, validation problems, conflicts and unimplemented operations. Mutations with an idempotency key reuse that key after a failed attempt. Seat holds use the seat ETag when supplied.

The purchase flow creates an order and displays its payment status. The contracts describe payment completion through an external payment provider without defining a browser checkout URL. Live payment completion requires that provider integration. Demo settlement is available only in demo mode.

## API coverage

The operation catalogue in `src/shared/api/operations.json` is based on the Milestone 2 OpenAPI drafts in `OneTicket-Main/docs/milestones/milestone2/`. The Operations workspace includes the 31 documented operations, with request forms and a JSON editor for browser-facing operations.

Notification operations are marked internal by the contract, as is the payment provider webhook. They are displayed for reference and are never called by the browser. The demo adapter models the browser-facing business operations for development and does not reproduce every backend rule.

The drafts may differ from the current service implementations. In particular, verify the hold request format and gateway routes as the services are integrated. Update the operation catalogue and the typed UI models when contracts change.

To regenerate the catalogue, install PyYAML in your Python environment and run:

```powershell
python tools/sync_contracts.py ../OneTicket-Main/docs/milestones/milestone2
```

Review the generated changes and run the tests after updating the contracts.

## Docker

```powershell
docker build --target development -t oneticket-frontend:dev .
docker run --rm -p 5173:5173 oneticket-frontend:dev
```

The development image starts in demo mode. For a static production image:

```powershell
docker build --target production -t oneticket-frontend:local .
docker run --rm -p 5173:80 oneticket-frontend:local
```

The production build defaults to gateway mode. Its API base URL can be set with the `VITE_API_BASE_URL` build argument.

For integration with Main's Compose project, add this service once the frontend repository is available at `services/frontend`.

```yaml
frontend:
  build:
    context: ./services/frontend
    target: development
  ports:
    - "5173:5173"
  environment:
    VITE_DEMO_MODE: "false"
    GATEWAY_URL: http://gateway:8080
```

This assumes the gateway service is named `gateway` and listens on port 8080 inside the Compose network. Adjust these values to the gateway deployment.

## Structure

- `src/App.tsx` composes routes and navigation.
- `src/features/` contains independent discovery, checkout, orders, tickets and operations modules.
- `src/shared/api/` contains API contracts, the client and the OpenAPI-derived operation catalogue.
- `src/shared/query/` owns server-state caching and write invalidation.
- `src/shared/ui/` contains reusable interface components.
- `src/demo/` implements the local demo adapter and its data.
- `src/styles.css` contains responsive styles and event illustrations.

See [frontend constraints](docs/constraints/frontend.md) and [pattern guidance](docs/constraints/patterns.md) for architectural decisions and open work. Repository instructions for contributors are in [AGENTS.md](AGENTS.md).
