# Route Handler contracts

All /api/v1 commands verify session, ownership and expected state. Critical writes take an idempotency key and request hash. Return 409 on stale state, changed quote, full slot or claimed order. After disconnect refetch canonical receipt. Use 401 for expired login, 403 for disallowed role, 404 for hidden objects, 422 for invalid fields, 429 for attempt limits. Never return private phone, proof or file URLs to another account.

| Resource and commands | Server contract |
|---|---|
| /auth/challenge, /verify, /me/role, /applications | Verify managed OTP, route active membership, preserve separate commercial verification. |
| /discover, /shops/{slug}, /products | Only public and eligible location listings. Shop owner edits own products. |
| /orders and /orders/{id}/accept, /ready, /cancel | Customer submits one-shop item IDs and accepted quote; server snapshots terms, emits order notice. Merchant can accept-and-ready. |
| /orders/{id}/assign, /pickup, /depart, /deliver | Verified rider or admin uses same atomic capacity/claim rule. Pickup requires shop acknowledgement, delivery requires valid PIN and method-specific collection. |
| /orders/{id}/confirm-direct, /report-remittance, /confirm-remittance | Shop checks direct receipt, rider reports settlement, shop confirms. Audit every transition. |
| /bookings, /bookings/{id}/accept, /reschedule, /agree-price, /start, /complete, /review | Provider accepts eligible slot, customer approves terms and completion; review unique on completed booking. |
| /me/access, /renewals, /coupons/redeem | Return source, price and effective dates. Validate grant and coupon on server; approve manual payment once. |
| /admin/routes, /plans, /campaigns, /coupons, /applications, /cases | Admin MFA and reason. Version changes and report from actual records. |
| /notifications | Own inbox keyed by membership. Emit order, assignment, pickup, delivery, receipt, booking and expiry events. |
