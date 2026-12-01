# One application, one database

```mermaid
flowchart LR
  Browser[Five role dashboards] --> App[Next.js App Router on Vercel]
  App --> Routes[Node Route Handlers and server functions]
  Routes --> Policy[Session, ownership and entitlement checks]
  Policy --> Modules[Catalogue, orders, delivery, bookings, subscriptions]
  Modules --> Atlas[(MongoDB Atlas)]
  Routes --> OTP[Managed phone verification]
  Routes --> S3[S3 image and private file storage]
  Modules -. optional email .-> SES[Amazon SES]
```

Vercel serves the entire React/TypeScript/Tailwind application and backend commands. Durable data, media and SMS delivery require external services. Use shared schema validation and domain services behind Route Handlers. A maintained session library issues rotated secure HttpOnly cookies after server verification of a managed OTP challenge. Use expiring challenges, resend/attempt limits and generic errors. Keep MFA and private admin provisioning. Reuse a bounded MongoClient pool per warm Node runtime, select a nearby region and monitor total connections. Avoid Edge runtime for driver-based handlers.

Serve thumbnails and paginate search. In-app notifications use durable event IDs and dashboard refresh. Compute deadlines on reads/writes; an optional single scheduled reminder job can call one authenticated idempotent endpoint. No long-running jobs required. Use S3 with scoped uploads and private reviewer links. Optional SES requires verified sender and production access. Consider CloudFront after measuring image transfer. Lambda/Scheduler and an AWS-managed DB add operational ownership and are deferred. GitHub Actions checks TypeScript, lint, Vitest, integration tests on a replica set and Playwright, then builds Next.js. [Cost scenarios](../operations/INFRASTRUCTURE_COSTS.md)

## Database comparison

| Criterion | MongoDB Atlas | PostgreSQL |
|---|---|---|
| Delivery speed and maintenance | Owner has production Atlas experience. Orders fit a single bounded document. Driver + runtime schemas keep dependencies small. | Requires SQL migrations and learning unfamiliar operational details, but relational reporting and joins are easier. |
| Consistency | Conditional single-document writes, unique indexes and transactions on replica sets. Multi-document checks require explicit shared writes to prevent races. | Foreign keys, unique/check constraints, range exclusion and transactions simplify arbitrary schedule overlaps. |
| Orders and rider claims | Embedded line and fee snapshots, guarded claim on single order. Multi-shop pickup simply queries assigned rider/date. | Order and item tables plus conditional assignment. Useful if split fulfilment later dominates. |
| Slots and subscriptions | Unique discrete slot keys, transaction on entitlement/coupon counters. History separate from current grants. | Arbitrary range reservations and reporting easier in SQL. Both can enforce a single renewal per receipt. |
| Cost and migration | Free 512 MB for development, paid shared and dedicated tiers. Check backup/connection limits. | Free serverless SQL available with compute/storage caps. Paid usage tracks compute and storage. Existing PostgreSQL was a proposal only; no application data, code or migration cost beyond redesign. |

Recommend Atlas for this scope. Revisit PostgreSQL if arbitrary multi-worker scheduling, extensive joins or regulatory reporting becomes central. [Atlas pricing](https://www.mongodb.com/pricing) · [Neon pricing](https://neon.com/pricing)

Phase 1 implementation at commit 3b50200 uses real password authentication keyed by email and hashed revocable database sessions. The local seed provisions a private TOTP-protected operator. The managed phone verification flow above is the preferred later integration. Atlas connectivity uses the MongoDB driver; verification ran on local MongoDB.
