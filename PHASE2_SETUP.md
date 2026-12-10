# SUGANDH VIRASAT — Deployment and administration

## Working architecture

- **React frontend:** Vercel at https://sugandhvirasat.vercel.app and Render at https://sugandh-virasat.onrender.com.
- **API:** Node/Express on Render, with Vercel `/api/*` traffic forwarded to Render.
- **Data:** MongoDB Atlas. All products and enquiries are shared by both frontend domains.
- **Admin:** Use https://sugandh-virasat.onrender.com/#admin (the Render-hosted admin interface). Session cookies are HttpOnly, Secure and SameSite=Strict.

Do not commit passwords, secrets or database connection strings. Do not copy your database credentials to frontend environment variables.

## Required Render environment variables

- `MONGODB_URI`: MongoDB Atlas connection string, stored privately.
- `MONGODB_DB_NAME`: usually `sugandh_virasat`.
- `ADMIN_USERNAME`: chosen administrator username.
- `ADMIN_PASSWORD_HASH`: bcrypt hash of the chosen password, not plaintext.
- `SESSION_SECRET`: strong random string (at least 32 characters).

Prefer a MongoDB account with `readWrite` permission for the application database only. Restrict Atlas network permissions after testing. Do not expose database secrets in tickets or screenshots.

## Admin features

- Overview: product/enquiry counts, new, in-progress and resolved enquiries, recent enquiries.
- Products: add, edit, activate, feature, delete, and upload or link an image.
- Enquiries: search by name, message, optional phone or fragrance; filter by type/status; update status; permanently delete with confirmation.
- WhatsApp follow-up link only appears when the customer provides a valid number in the contact form. Enquiries created before that field existed do not have a saved contact number.

## Optional Cloudinary image uploads

The admin form accepts an HTTPS product image URL without any extra configuration. **Direct upload is optional** and is disabled until all three Render variables are set:

- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

The backend returns a short-lived, authenticated, signed Cloudinary upload request, and the browser uploads the image directly to Cloudinary. The API secret is never sent to the browser; the signature is only available after admin authentication. JPG, PNG or WebP up to 5 MB is accepted by the UI. **Set equivalent file-size, format, and folder restrictions in Cloudinary** before allowing production uploads, since browser validation alone is not an upload security boundary. Never place the API secret in Vercel frontend variables.

After uploading, click **Save product** to record the image URL. Cloudinary asset deletion/orphan cleanup is not implemented, so deleted products do not delete their Cloudinary images automatically.

## QA checklist

1. Confirm `GET /api/health` responds `{"ok":true,"database":"connected"}` through Render and Vercel.
2. Log into Render admin; confirm unauthenticated administration requests return 401.
3. Create/edit an active test fragrance with a 3 ml/6 ml/12 ml selection, then verify it in the public collection; remove the test product afterward.
4. Set an item Featured and verify it appears in the homepage featured section; uncheck it and verify it disappears.
5. Send a test enquiry with at least five characters in the message and an optional valid contact number. Confirm it appears once under Admin → Enquiries on Render, and then delete that test record.
6. Filter by status and type; verify status changes persist after refresh.
7. For direct upload (when enabled), test a small JPG, PNG or WebP file; save the product and check its public image.
8. Run `npm test`, `npm run build`, and `npm audit` and review failures before release.

## Limitations and privacy

The admin listing currently returns up to 200 enquiries; pagination/export is not implemented. Permanent deletion requires a browser confirmation and cannot be undone. Only collect contact details needed to respond; publish an appropriate privacy notice and retention policy before broad customer acquisition. Back up MongoDB data before bulk cleanups. No product prices or payments are supported. Illustrative catalogue images may differ from actual packaging.

## Starter catalogue (one-time)

On the first successful MongoDB connection after this release, the backend checks a one-time migration marker, `starter-heritage-fragrances-v1`. If it has not already run, the migration **adds only missing** fragrances from the ten-product collection (`SV-001` to `SV-010`). It never overwrites an existing record or reactivates an inactive product, including those created through Admin. Once the migration completes, the marker prevents future redeployments from recreating products deleted by the administrator.

The fragrances are **illustrative catalogue concepts**, with descriptions written as scent inspiration rather than verified formulation or inventory claims. Bottle artwork remains conceptual until genuine product photography is uploaded. Prices remain hidden, and customers enquire rather than purchase online.

You can edit, deactivate, feature, or delete these records using the ordinary admin dashboard. This migration is a one-time production data write: back up MongoDB before deploying if necessary.

## Catalogue expansion — SV-011 through SV-020

A separate one-time migration, `heritage-fragrances-11-to-20-v1`, adds up to 10 new **concept** fragrance records on first database access following an updated Render backend deployment. It does not modify any existing record (including inactive products), and it writes a migration marker so it will not restore an admin-deleted product on subsequent restarts.

The ten additions are Raat Ki Rani, Bela-e-Noor, Nargis Nazakat, Hina-e-Kannauj, Baarish-e-Sahar, Amber-e-Shahi, Oud Gulzar, Kasturi Noor, Ilaichi Mehfil, and Zafran-e-Khas. Each entry starts as active, with 3 ml, 6 ml and 12 ml sizes, a descriptive scent-inspired concept and no price. They are **proposed catalogue concepts**, not verified manufactured products or inventory declarations. Admin can edit, hide or delete them.

The initial image presentation uses distinguishable illustrated bottle concepts with individual fragrance colours, not real product photography. Admin-uploaded HTTPS product images override the illustrations. To verify: deploy the new backend code to Render, confirm `GET /api/products` returns 20 records (if the original 10 are still present), and check `/#shop` on Vercel. If automatic Render deployments lag, manually deploy latest GitHub main and check again.
