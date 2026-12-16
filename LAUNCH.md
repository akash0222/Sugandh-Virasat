# Sugandh Virasat release checklist

## Before deployment

- [ ] Match the release commit to the Vercel preview and the API deployment candidate. Review the diff and record both previous production commit IDs for rollback.
- [ ] Run the build, dependency audit, browser suite, disposable MongoDB order workflow and mobile Lighthouse tests. Check warnings and compare the three-run medians on both routes with Phase 25.
- [ ] Verify prices, stock, pack sizes, illustrations and delivery coverage with the merchant. Keep illustration labels until photographs are confirmed. Confirm the privacy notice and the optional measurement wording.
- [ ] Confirm that the shipping policy and courier estimates use the same starting point and units. The existing policy gives business days after dispatch. Admin estimates use calendar days after order placement. Do not copy those numbers unchanged.
- [ ] Confirm email delivery, COD fulfilment, cancellation, returns, refunds and staff permissions in staging. Use a controlled test account and disposable order data.
- [ ] Check the database backup and confirm the API can create the expiry index on field_counts. Deploy the API before the frontend. Confirm the owner report is accessible and anonymous access is denied.

## After deployment

- [ ] Verify the exact production commits in Render and Vercel. Check the homepage, one product per category, robots.txt, sitemap.xml and product-sitemap.xml. Compare unique URLs to the active catalogue and inspect canonical links, social previews, offers and breadcrumbs.
- [ ] Test mobile search, keyboard navigation, add/remove, a serviceable and an unserviceable PIN, and sign-in return. Stop before placing a live order unless the merchant has arranged a controlled purchase.
- [ ] In Privacy policy, enable performance sharing on a test browser. Reload the homepage, use a control, then hide the tab. Confirm the owner dashboard under Real-user performance shows counts. Disable sharing, reload and confirm no further measurement posts.
- [ ] Check the owner dashboard daily for the first week. Compare good, needs improvement and poor counts separately for home, shop and product. Investigate a drop in good share alongside release timing, sample counts and device testing.

## Measurement scope

Visitors opt in on each browser. Collection starts on a subsequent full load of a supported route and stops on route change. Interaction measurements require user input. The 28-day report shows measurement counts by performance band, not unique shoppers or exact percentile timings. The client sends no URL, customer identifiers or raw timing in the JSON body. Normal hosting access logs are separate. Daily counters expire after approximately 30 days. The API accepts up to 600 valid submissions per process per minute. Treat this as directional feedback from participating browsers.

## Rollback

If checkout totals, sign-in, order creation or inventory are wrong, pause affected ordering and reconcile existing order IDs before any retry. Restore the previous frontend deployment, then the compatible API revision if needed. Preserve customer and order data. Recheck the checkout and order history before reopening.
