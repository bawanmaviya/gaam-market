# Evidence index

| ID | Activity | Status |
| --- | --- | --- |
| [INIT-001](stages/01-problem-understanding/INIT-001.md) | Competition workspace initialization | Completed |

Use the [task template](TASK_EVIDENCE_TEMPLATE.md) for significant work. Update the linked prompt, session, model, capability, decision and approval records where applicable.

- [PLAN-001](stages/02-requirements-analysis/PLAN-001.md) records the intake, subsequent brief receipt and planning proposal.

- [PLAN-002](stages/03-planning-and-architecture/PLAN-002.md) records the current human-led revision, comparison and pending approvals.

- [BUILD-001](stages/04-implementation/BUILD-001.md) records the verified Phase 1 implementation, test outcomes, limitations and local commits.

- [INFRA-001](stages/04-implementation/INFRA-001.md) records Atlas persistence verification and the Google configuration checkpoint.

- Shop catalogue checkpoint. The participant authorized moving from infrastructure into marketplace features. Codex added an isolated CI workflow, a private cloud operator command and [operator instructions](../operations/CLOUD_ADMIN.md), then implemented approved sellers’ product creation, editing and availability and public shop browsing. A development Atlas check caught a duplicate-key race during simultaneous create requests. After the fix, duplicate creation, exact paise storage, availability edits, pending and cross-owner denials, stale-edit handling and fixture cleanup passed. Lint, eleven unit tests and the production build passed. The runtime dependency audit reported zero vulnerabilities. GitHub Actions runner access remains [blocked](stages/08-automation/README.md); operator provisioning on the hosted database awaits the participant.

Hosted acceptance for 2a30d4e: Vercel reported Ready. Browser checks on the stable staging URL loaded the shop directory at widths of 360, 768 and 1280 pixels without horizontal overflow. The signed-out seller product page redirected to login and an anonymous product write returned 401. A live approved-seller walkthrough remains pending.

### Single-shop order requests — 18 December 2026

Participant direction: continue marketplace features with email authentication. Implementation and testing covered the customer cart, scheduled checkout, administrator delivery windows and shop confirmation. The order stores the agreed prices, delivery charge, rider payout and address. A MongoDB transaction reserves capacity together with the order. Declining releases the reservation once.

The development Atlas integration check in `scripts/check-orders.ts` exercised changed prices, cart identity, duplicate checkout, a full window, another shop's attempted decision, repeated decline and subsequent confirmation. It passed and removed its synthetic fixtures. Eleven unit tests and standalone type checking passed. No payment or rider assignment was attempted. The next workflow is assignment of confirmed orders for delivery.

Codex inspected the repository, edited the order service, database indexes, routes and views, and ran the checks. High reasoning effort is recommended for transaction review. Actual model variant and effort: Not automatically available. Requires participant confirmation.

Vercel reported Ready for commit `81c08a5` on the staging alias. ESLint and the production build passed. A signed-in staging customer saw the cart and order empty states. An HTTP check expecting status 307 failed because the response was 200. Chrome then confirmed both seller orders and admin windows navigated the customer to their own dashboard. All four page checks fit a 360-pixel viewport. A populated checkout through the hosted browser still requires a staged seller, product and delivery window.

### Rider assignment and parcel handover — 18 December 2026

Participant request: “test a full checkout on staging with an approved shop, product and delivery window, then continue with rider assignment, pickup and delivery confirmation.”

Codex used Chrome with separate synthetic shop and customer sessions on the staging site. The test seeded an approved shop and a one-place route window, then created the product through the seller interface. Two ₹25 packs plus ₹40 delivery produced a ₹90 checkout. Customer and shop saw confirmation, and the window had zero places left. The first run timed out waiting for the browser load event. The repeat checked navigation and visible order state separately and passed. Each run removed its own order, catalogue, location, window and account fixtures.

Implementation and testing covered rider route selection, self-claim or admin assignment, pre-handover release, named shop handover, assigned rider pickup and a single-use customer delivery code. The code expires after 15 minutes and permits five attempts. Delivery records custody only. COD collection, shop settlement, rider payment and failed-delivery recovery remain separate work.

The development Atlas test passed concurrent claims, wrong route, manual replacement assignment, stale shop handover, wrong rider, wrong customer, early delivery, exhausted code attempts, code replacement and replay rejection. Eleven unit tests passed. Actual model variant and reasoning effort: Not automatically available. Requires participant confirmation. Recommended effort: high for concurrency and custody transitions.

Vercel reported Ready for `248767f`. A second hosted Chrome test used separate approved synthetic shop, rider and customer accounts at a 390-pixel viewport. After the shop confirmed the basket, the rider selected the route and claimed the order. The available offer omitted the street address. The shop confirmed handover and the rider confirmed pickup. Once the scheduled window opened, the customer obtained a code, the rider submitted it and the customer saw “Delivery: delivered.” The full run passed and its scoped cleanup completed. The first delivery-run attempt exceeded a 20-second staging navigation assertion. Increasing the browser wait and retrying with new fixtures passed. No identity documents, passwords or handover codes are retained in evidence.

ESLint, standalone TypeScript, eleven unit tests and the production build passed. Admin assignment was exercised on development Atlas. The hosted browser run exercised rider self-claim. [Hosted browser check](../../scripts/check-staging-delivery.ts) · [Concurrency and authorization checks](../../scripts/check-orders.ts).

Changed files for this milestone are the delivery service, delivery list and customer code components, order views and types, database indexes, dashboard navigation and action handler, the two order/delivery check scripts, and this evidence index. Lifecycle coverage includes implementation, testing, review and deployment. Codex used repository inspection, code editing, terminal checks and browser automation. Runtime identity available at final evidence review is gpt-6-astra. Actual reasoning effort remains unavailable. The implementation used customer-requested codes in the signed-in order page and a route defined by pickup location and the rider’s home location.

### COD collection, settlements and failed-delivery recovery

Participant authorized the approved COD rules, shop settlements and failed delivery recovery with staging tests. Implemented COD/direct-shop selection, shop acknowledgement of direct payments, transactional rider exposure reservation, explicit cash collection, separate product amount, delivery fee and rider earnings, next-calendar-day deadline in Asia/Kolkata, rider UPI/cash reporting, shop confirmation and audited administrator confirmation/dispute. Pilot settings initialize only when missing and remain editable. Existing orders without a payment choice prompt the customer to select one before assignment.

Rider failed-delivery reporting preserves custody. Shop return confirmation releases COD exposure. Customer rebooking reserves a same-price window and requires shop acceptance again. Previous custody is retained in delivery history. Failed deliveries do not record collected funds. Operational decisions used for this implementation are full-amount settlements and customer-initiated rebooking at the original charge.

Development Atlas passed concurrent claims under the COD limit, prepaid assignment at a full COD balance, settlement dispute/report/confirmation, unauthorized confirmation, repeat confirmation rejection, IST deadline calculation, failed delivery, return authorization and rebooking. Eleven unit tests passed. Actual model gpt-6-astra is supplied by the runtime. Actual reasoning effort is not automatically available and requires participant confirmation. Recommended effort is high for monetary concurrency. Lifecycle coverage is implementation, testing, review and deployment. Hosted verification remains pending this commit.

Hosted result for `ac39d90`: Vercel reached Ready. The Chrome run passed product creation, ₹90 checkout, rider assignment, handover, customer-code delivery with explicit COD collection, rider UPI report and shop settlement confirmation. It then used a separate synthetic picked-up parcel to test failed-delivery reporting, shop return acknowledgement and customer rebooking. The returned parcel's new request was persisted. The original delivered order recorded ₹40 rider earnings separately from the ₹50 shop amount. Scoped fixture cleanup completed.

The first run loaded the seller page before the rider payment report finished saving and timed out looking for the confirmation form. The browser test now waits for “Settlement: reported” before switching sessions. The repeat passed. Lint, TypeScript, all eleven unit tests, development Atlas checks and production build passed. Hosted tests used simulated cash and UPI references. No money was transferred. Admin dispute resolution and overdue handling have not received a hosted administrator browser walkthrough.

Files changed include payments.ts, PaymentPanel.tsx, deliveries.ts, Deliveries.tsx, orders.ts, OrderViews.tsx, mongo.ts, the action route, both order check scripts and this evidence index. Remaining limitations include partial collections/refunds and rebooking at a different delivery price. Rebooking requires a returned parcel and a same-price available window.

### Administrator settlement review

Participant requested hosted dispute and overdue checks, fixes and evidence. Codex ran scripts/check-admin-settlements.ts at 390 pixels with a temporary TOTP administrator and two synthetic COD orders. Overdue classification passed. The browser found a repeat dispute button after dispute submission. Review found the server accepted that transition too. PaymentPanel.tsx hides the duplicate action and excludes payment references and internal event reasons from customer views. payments.ts rejects a repeat dispute inside the transaction. Recommended reasoning effort is high for settlement integrity. Runtime model gpt-6.3-astra. Actual effort is not automatically available and requires participant confirmation.

Vercel reported Ready for df55002. On the hosted admin deliveries page, the rerun passed TOTP sign-in, overdue and future-date classification, dispute creation, duplicate button removal, HTTP 409 on replay, administrator confirmation and overdue warning clearance. Atlas contained exactly two events for the test order with actor, timestamp and reason. The 390-pixel viewport had no horizontal overflow. The script removed its synthetic orders, operator and sessions. ESLint, eleven unit tests and the production build including TypeScript passed. Customer note visibility was reviewed in code only.

### Local workers and direct service bookings

Participant requested the approved local service flow and staging verification. Codex inspected P0 services, user flows and criterion A7, then added the directory, provider availability, customer requests, role dashboards, versioned proposals, direct payment instructions, customer completion and reviews. Pilot appointments use fixed one-hour slots in IST and the customer’s saved locality. Requests reserve a slot until cancellation, decline or completion. A partial unique MongoDB index prevents overlapping reservations. The provider sees the visit address after acceptance. Customer approval changes time and price together.

Implementation, review and testing used repository editing, terminal checks and Playwright. Runtime model gpt-6.3-astra. High effort recommended for collision handling. Actual reasoning effort is not automatically available and requires participant confirmation. The hosted script uses synthetic participants and advances the test appointment clock after rescheduling to exercise completion.
