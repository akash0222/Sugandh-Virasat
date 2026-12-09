# Phase 2 — Admin & enquiry setup

## Status

This branch implements a first version of the admin UI and MongoDB API, but is **not ready for production** until credentials, database, tests and smoke checks are configured. Keep this PR unmerged until the checks complete.

## Environment

Set in Vercel Project Settings > Environment Variables (production and previews as appropriate):

- `MONGODB_URI`: MongoDB Atlas connection URI. Keep secret; never commit.
- `MONGODB_DB_NAME`: `sugandh_virasat` (optional).
- `ADMIN_USERNAME`: choose a unique admin username.
- `ADMIN_PASSWORD_HASH`: bcrypt hash of your chosen high-entropy password; do not use plaintext. E.g. `node -e "const b=require('bcryptjs');console.log(b.hashSync(process.argv[1],12))" "YOUR_PASSWORD"`.
- `SESSION_SECRET`: at least 32 cryptographically random characters.

MongoDB Atlas network access must allow the deployed Vercel function's outbound connection; use an appropriately secured connectivity setup and minimum-privilege database user.

## Routes

- Public: `GET /api/products`, `POST /api/enquiries`
- Admin: `POST /api/admin/login`, `POST /api/admin/logout`, `GET /api/admin/session`, `GET/POST /api/admin/products`, `PATCH/DELETE /api/admin/products/:id`, `GET /api/admin/enquiries`, `PATCH /api/admin/enquiries/:id`
- Health: `GET /api/health`

Admin page: `/#admin` (not linked in the public navigation). This is **not** the security boundary: all administrative API endpoints verify an HttpOnly, Secure, SameSite=Strict JWT cookie.

## Important

- The sample ten catalogue fragrances remain available as fallback when MongoDB is not configured or contains no active products.
- Product illustrations are conceptual. An image URL field is supported, but photo upload to Cloudinary is **not yet implemented**.
- Contact-form enquiries are saved to MongoDB only when the database is configured. Direct WhatsApp enquiries are not automatically recorded.
- Online payments and prices are not included.
- Before activating this in production: verify auth, endpoint authorization, rate limiting, Vercel routing, enquiry flow, and accessibility.
- All customer information should be handled with an appropriate privacy notice, access controls, and a deletion/retention policy before production data collection.
