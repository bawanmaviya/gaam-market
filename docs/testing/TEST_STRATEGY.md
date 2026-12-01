# Verification plan

Trace every P0 release check to A1–A10. Use synthetic addresses, products and cash. Label fixtures in screenshots and keep test OTPs isolated from production. Record commit, environment, commands, observed outcomes and artifacts after execution.

- Unit tests cover INR rounding and allocations, state/actor transitions, IST cutoff boundaries, capacity math, coverage and fixed-price service terms.
- Database integration runs real migrations on empty and previous sample schema. Use independent database connections synchronized on the final slot, last stock unit, trip claim and checkout key. Verify both responses, committed row counts, ledger balance and rollback after injected failure.
- API tests exercise every protected endpoint across owner, different owner, wrong role, pending and suspended role. Check session revocation, rate limits, validation, CSRF and upload access.
- Browser tests cover all three workflows with separate sessions for the five roles, including rejection, failed drop, rescheduling, dispute and repeated submit after connectivity loss. Validate rendered operational counts against seeded database state.
- Test Android-size Chromium and iPhone-size WebKit, one tablet and desktop. Check three locales, keyboard, screen reader, zoom and contrast. Measure first usable catalogue under throttled mobile network with 20 products. Proposed target under four seconds on documented profile; report device and traces.
- Before release test restore, health/readiness endpoint, deployment rollback and secret filtering. Run lint, types, unit, integration, E2E and production build in CI. Escalate a failing money, security or core journey gate before submission.

Application execution awaits implementation. Planning evidence consists of document checks only.
