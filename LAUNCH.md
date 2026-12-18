# Sugandh Virasat launch guide

## Check the store before opening orders

1. In **Admin → Overview → Launch checks**, select **Run checks**. Review the count of products and packs ready for COD, the sign-in methods, delivery configuration and the three published policy texts. The check only reads settings. A missing optional email provider does not block Google sign-in or COD.
2. In **Inventory & Delivery**, verify the serviceable PINs, charges, free-delivery threshold and delivery windows. Confirm a supported PIN and an unsupported PIN on the customer site. The shipping policy describes business days after dispatch. Configured estimates use calendar days from order placement. Keep those time periods distinct.
3. Confirm the current products, sizes, pricing, stock and illustrations. Retain the illustration labels until original photos are available. Review support details, the privacy notice, return terms and optional measurement wording.
4. In **Business Profile**, verify the display name, seller address, contacts and order reference prefix. New orders capture these fields at checkout. Blank seller fields are omitted on the printed copy. Use **Print order copy** for confirmed, packed, shipped or delivered orders. Only the signed-in buyer, owner or fulfilment staff can access a copy. It shows stored line amounts, shipping, discounts and order total. GST is not calculated. It does not certify payment.
5. Confirm the database backup and review the production build and API commit IDs. Keep the last known compatible pair available for rollback.

## Verify a release

- Run the build, dependency audit, browser suite, disposable database workflow and mobile Lighthouse checks. The browser suite uses a separate local store with a temporary database for desktop and mobile checkout. It captures a test sign-in code locally and checks dispatch, order history, printed totals and sign-out. It never needs production accounts.
- After merging, confirm the release ID in GitHub, Vercel and Render. Check **Production verification** in Actions. It reads the public catalogue, checkout configuration, sign-in configuration, homepage, one product page per category, crawler instructions and sitemaps. Review business warnings separately from deployment health. If a deployment is missing, check the service queue and events before redeploying.
- Check Google sign-in with a merchant-controlled account and verify return to checkout. Stop before placing a production order unless a controlled purchase has been arranged. If transactional email is enabled, validate the sender with a controlled inbox before relying on it.
- Review the owner performance dashboard after release. Compare data from the same routes and device classes with prior releases.

## Measurement scope

Visitors opt in on each browser. Collection starts on a subsequent full load of a supported route and stops on route change. Interaction measurements require user input. The 28-day report shows measurement counts by performance band, not unique shoppers or exact percentile timings. The client sends no URL, customer identifiers or raw timing in the JSON body. Normal hosting access logs are separate. Daily counters expire after approximately 30 days. The API accepts up to 600 valid submissions per process per minute. Treat this as directional feedback from participating browsers.

## Rollback

If checkout totals, sign-in, order creation or inventory are wrong, pause affected ordering and reconcile existing order IDs before any retry. Restore the previous frontend deployment, then the compatible API revision if needed. Preserve customer and order data. Recheck the checkout and order history before reopening.
