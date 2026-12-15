# Sugandh Virasat

Sugandh Virasat is a React + Vite fragrance storefront with an Express API and MongoDB-backed administration, including a cash-on-delivery (COD) ordering workflow.

## Features

- Public fragrance catalogue with product photos, sizes, search and browsing.
- Admin authentication, product management, inventory and delivery configuration.
- COD checkout with stock reservation, retry/idempotency safeguards and cart persistence.
- Customer order tracking using validated order lookup, with status history and merchant-provided dispatch details.
- Admin order management, status transitions, fulfilment details and WhatsApp follow-up.
- Shipping/delivery configuration and policy content management.

**Important:** Feature code being present does not mean the shop is operational for every destination. Administrators must configure real stock quantities, serviceable PIN codes, shipping rates, pricing and approved policy text before accepting customer orders. Confirm the live production settings and test an order end to end before launch. Do not turn on online payments; this project is configured for COD only.

## Project setup

Requirements: Node.js and npm, and the applicable server environment configuration.

```bash
npm install
npm run dev
npm run build
npm test
```

The project uses these npm scripts:
- `npm run dev`: Vite development server
- `npm run build`: Vite production build
- `npm run preview`: preview Vite build
- `npm start`: Express server
- `npm test`: Node test runner (`tests/*.test.js`)

Vercel uses the Vite framework with `npm run build` and `dist` as the output directory, and an `/api/:path*` rewrite to `/api/index`.

## Operational checks before COD launch

1. Review product images/descriptions, active variants, displayed prices and actual inventory for each size.
2. Set valid delivery PIN codes, shipping charges and service availability. Confirm unsupported PIN codes cannot order.
3. Publish approved shipping, returns/refunds, privacy and terms content.
4. Test COD checkout, checkout retries, stock decrement, cancellation/restoration and customer order tracking.
5. Test admin workflows (product edits, inventory, order statuses and dispatch details), mobile navigation and accessibility.
6. Verify deployments and backend/database connectivity separately; a successful frontend build alone does not verify operations.

## Security and content

- Never commit credentials, API keys or database connection strings.
- Configure production secrets via the hosting environment and rotate any credentials previously shared in chat or elsewhere.
- Product imagery and business details must be validated against actual offerings before publication.
- Business contact details should be maintained and verified in the live admin configuration.

Project: https://sugandhvirasat.vercel.app/

### Authenticated workflow test

With Node 22.13+ and development dependencies installed, run `npm run test:workflows`.
The first run downloads MongoDB 7.0.24 for a disposable local replica set.
The test starts its own database, generates temporary owner credentials, captures
email codes locally and exercises the Express routes with Supertest. It uses no
production data, outgoing email or payment transfers. It covers sign-in, saved
products, COD checkout retries, fulfilment, review moderation, returns, manual
refund recording, cancellation, inventory and logout. Run `npm test` separately
for the standard suite.
