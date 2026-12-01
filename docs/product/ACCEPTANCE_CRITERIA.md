# Release checks

Proposed release gates. Execute against the same release candidate and retain evidence IDs.

| ID | Given / action | Required observable outcome |
|---|---|---|
| A1 Access | Register via each public card, log out and back in, switch an approved test membership, then suspend it | Only four public choices. Active approved role lands on its dashboard. Pending/rejected roles see status. Suspended session loses business access on its next request. |
| A2 Discovery | Change zone, disable a shop, archive a product and search as a customer | Only active, approved, covered listings appear. Deep-link checkout repeats eligibility check. Manual address works with GPS denied. |
| A3 Checkout | Submit a mixed shop basket, a changed-price basket and two simultaneous identical checkouts | Mixed basket is refused or explicitly split before payment. Changed total requires consent. One idempotency key produces one order and one receipt. |
| A4 Preparation and batching | Merchant rejects, accepts then prepares, misses cutoff or offers an oversized parcel | Only ready eligible parcels enter the selected dated trip, total weight/volume stay in bounds, affected customers see revised windows or cancellation. |
| A5 Delivery and cash | Two riders accept one slot, then replay pickup, drop and cash receipt | One assignee. Only assigned rider with valid proof advances custody. Exact collection is posted once. Failed drop stays outstanding for return. |
| A6 Booking | Two customers request the same slot, provider accepts, customer confirms work and posts review twice | At most one confirmed job per provider/time. Only its customer can confirm and review once. Extra charges require separate consent. |
| A7 Reconciliation | Compare ₹540 receipt, ₹475 seller, ₹30 rider and ₹35 remainder using example terms | Integer-paise entries balance. Duplicate handover has zero additional effect. Shortfall opens a case and remains outstanding. |
| A8 Admin | Approve all three commercial roles, disable a zone, count actual pending work, resolve a complaint | Changes affect eligibility, admin counts match database queries and each privileged change records actor, reason and time. |
| A9 Isolation and recovery | Change resource IDs and request stale transitions as another user. Retry after a network disconnect | No private data disclosed or mutated. Conflict gives current state and permits a safe retry. |
| A10 Usability | Complete three journeys at 360px and desktop widths, in three locales, with keyboard and slow-network profile | No horizontal page scrolling, missing critical translations or unlabeled controls. Status survives refresh. No payment, address or private pages cached offline. |
