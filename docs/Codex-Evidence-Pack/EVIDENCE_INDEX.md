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
