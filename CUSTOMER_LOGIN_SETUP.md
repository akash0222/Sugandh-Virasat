# Google Sign-In and Email OTP Activation

The storefront provides a customer account at `/#account`. It supports two independent sign-in options:

1. **Google Sign-In**: create an OAuth 2.0 Client ID of type **Web application** in Google Cloud, add `https://sugandhvirasat.vercel.app` to **Authorized JavaScript origins**, configure the consent screen, and set `GOOGLE_CLIENT_ID` on the **API/backend host**. If Google reports a restricted test mode, add intended test users or publish the OAuth application appropriately. Google verifies ID tokens on the server against its public signing keys, expected issuer, and your exact OAuth client ID.
2. **Email OTP**: configure a Resend account, verify a sending domain and sender address, then set `RESEND_API_KEY` and `RESEND_FROM_EMAIL` on the **API/backend host**. OTP codes are delivered only through that configured provider, stored in the database only as HMAC-SHA256 hashes, expire in 10 minutes, and are one-time-use.

Set `SESSION_SECRET` (minimum 32 random characters) and `MONGODB_URI` as required by the existing application. Never commit actual secrets, expose them in frontend builds, or send them in chat. Google client IDs are public identifiers, not client secrets. The customer account configuration endpoint advertises which options are enabled.

## Important rules and limitations

- **New COD orders require verified customer sign-in.** Customers may browse and prepare their shopping bag before sign-in; checkout resumes afterward. Historical guest orders remain trackable by reference and phone.
- Historical guest orders are **not** automatically claimed by someone just because they use a matching email address. Guests can still track specific orders with their existing reference and checkout phone via My Orders.
- Account wishlists can be transferred explicitly between local device storage and the authenticated cloud account; they are not overwritten automatically.
- Admin authentication and customer authentication have separate session audiences. A customer token cannot authorize admin endpoints.
- Legacy Twilio SMS OTP endpoints are removed. A real Google OAuth client or verified Resend sender is required; without either, customer login is unavailable.
- Google sign-in does not have per-SMS-OTP fees. Email delivery service quotas and pricing can change.
- Before enabling: test Google login, valid/invalid/expired email OTP, resend rate limits, sign out, separate customer identities, account-scoped orders, wishlist changes and authenticated COD checkout in the deployed environment (use a designated test account and avoid real fulfillment).
