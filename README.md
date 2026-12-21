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


### Production release verification

Both Vercel and Render are linked to `main`. The production verification job checks the exact deployed revision on both hosts, same-origin API health, the public catalogue, sign-in provider configuration, anonymous customer/admin session rejection, and sitemap routes. It does not place live orders or send email.

If Render auto-deploy does not start, configure the optional GitHub Actions repository secret `RENDER_DEPLOY_HOOK_URL` using the existing service's deploy hook in the Render dashboard. Do not commit or paste the hook URL into logs. The verification job will request a single fallback deploy after waiting three minutes for automatic deployment. Without the secret it reports the stale revision and fails if the services do not synchronize within the polling deadline. Manually rerun the verification workflow against `main` after the intended revision is live.

Google and email-code sign-in are independently configured. Google requires `GOOGLE_CLIENT_ID`, the production website's authorized origin in Google Cloud, and a valid `SESSION_SECRET`. Email verification requires an approved Resend sender and `RESEND_API_KEY` / `RESEND_FROM_EMAIL`. Configure these credentials directly in Render; never expose them in frontend variables. A provider configuration check is not proof that a real customer's OAuth or email delivery works. Complete a controlled real sign-in before launch.
