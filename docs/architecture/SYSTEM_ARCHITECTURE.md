# Architecture proposed for approval

One Next.js application handles the five dashboards, sessions and domain commands. Keep the database, SMS provider and object storage behind server-owned interfaces. Render public catalogue pages on the server, send small interactive forms and paginate lists. Grow by indexing and distributing image traffic before splitting the service.

```mermaid
flowchart LR
  Browser[Responsive web client] -->|HTTPS| App[Next.js modular monolith]
  App --> Identity[Managed phone authentication]
  Identity --> SMS[SMS provider]
  App --> Policy[Membership and ownership checks]
  Policy --> Commands[Domain commands]
  Commands --> DB[(PostgreSQL)]
  App --> Files[Public images and private evidence storage]
  DB --> Events[Durable notification records]
  Events --> App
  App -. future verified events .-> Gateway[Payment gateway sandbox]
```

| Layer | Recommendation | Alternative and trade-off |
|---|---|---|
| UI / backend | React, Next.js, TypeScript, Tailwind, selected accessible primitives only. Server-rendered pages and REST command handlers share domain services. | Django templates + PostgreSQL offers excellent admin and fewer JS dependencies. Prefer it if the participant has substantially stronger Python experience. Separate React SPA and Express adds another deployment. |
| Database | Managed PostgreSQL with Prisma for ordinary queries and migrations, reviewed SQL for locks, exclusion constraints and ledger checks. | SQLite is useful locally but a poor concurrency rehearsal. A document store complicates cross-resource transactions. |
| Identity / access | Managed Supabase Auth phone OTP, approved SMS provider, TOTP admin step-up. Check current role and ownership in application transaction. | Custom OTP introduces expiry, delivery and recovery work. Evaluate MSG91 through a supported integration or server-side SMS hook after delivery testing. Email can supplement phone later. |
| Storage | Supabase Storage with separate public derivative and private document buckets, signed short-lived access. | Direct S3 works well but adds account policies to maintain. |
| Money | Cash records and manual reconciliation. Razorpay test mode optional after core workflows pass. | Online-first collection adds asynchronous failure and settlement dependencies. |
| Notifications / jobs | Write in-app notification in same transaction as domain event. Poll on dashboard refresh. Use a scheduled idempotent job for reminders/expirations when needed. Enforce cutoff synchronously. | Queue and worker, SES, SMS, WhatsApp and push add vendors and retries. Introduce only for measured gaps. |
| Hosting | One managed Node service on Render plus managed database/auth/storage. Isolate development and release secrets. | Vercel simplifies preview hosting but requires evaluating commercial plan and pooled connection limits. Self-managed VM trades cost for patching and backups. |
| PWA | Responsive browser first. Manifest and installable public shell optional. Authenticated operations always require server confirmation. | Native application duplicates distribution and verification work. |
| Tests / CI | Vitest for domain functions, actual PostgreSQL for transactions, Playwright for Chromium/WebKit mobile and desktop, GitHub Actions for PR checks. | Browser-only testing misses race conditions. A separate CI service adds setup. |

**Modules.** Identity owns profiles, memberships and applications. Geography owns zones and routes. Catalogue owns offers, stock and coverage. Commerce owns carts and order snapshots. Dispatch owns trips, assignments and custody. Services owns time holds and bookings. Finance owns receipts, balances and corrections. Operations owns approvals, cases and audit. Modules expose commands within one process. Only their owning code writes their tables.

**Authentication.** Phone → short-lived OTP challenge → verify with identity service → secure session cookie → fetch active memberships → redirect to last eligible dashboard or role picker. A single pending membership lands on application status. Require a fresh factor for admin work. Protect mutation cookies with Secure, HttpOnly, SameSite, origin/CSRF checks, expiry and revocation. Verify identity server-side and re-evaluate suspension on every protected request.

**Deployment.** CI builds a release with locked dependencies, runs migrations against a clean and prior sample schema, runs tests, then produces a runnable build. After approval, apply additive migrations, run smoke journeys against a staging database, then promote the tested revision. Roll back the app to the prior compatible build. Restore data separately from a tested backup. Keep demo identity fixtures isolated from live OTP configuration.

**Indicative monthly infrastructure.** For one small always-on service, one small paid database/auth/storage project, 100 trial users, 300 OTP sends and light image traffic within allowances, budget USD 7 + USD 25 = USD 32 base, plus 300 × quoted local SMS price, applicable tax, domain and overages. Free/local development can reduce the base to zero within allowances. An extra project, backup retention, worker or paid workspace changes the figure. Obtain the actual provider quote before spending. [Render pricing](https://render.com/pricing) · [Supabase pricing](https://supabase.com/pricing) · [Phone login](https://supabase.com/docs/guides/auth/phone-login)
