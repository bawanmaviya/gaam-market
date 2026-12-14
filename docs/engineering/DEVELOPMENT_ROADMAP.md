# Revised 30-day roadmap

Assumes one developer and thirty available days. Confirm deadline before dating milestones. Each phase ends with recorded commands, tests, commit and evidence. Use medium effort for standard CRUD, high for identity, money, access and races, low for copy; record actual settings separately.

| Days | Daily deliverables | Dependencies and gate |
|---|---|---|
| 1–5 | 1 approve scope and exposure/fee policy; 2 email authentication and Atlas transaction spike; 3 app/CI and locale foundation; 4 sign-in and five role routes; 5 admin verification and locations | Approved architecture. A1, first security review and CI run. |
| 6–10 | 6 shop onboarding; 7 products/images; 8 storefront/search; 9 one-shop cart and fixed quote; 10 checkout retry and shop readiness | Eligible users and zones. A2–A3. |
| 11–16 | 11 route cutoff/window; 12 availability, claim and backup; 13 pickup/drop PIN; 14 direct shop UPI confirmation; 15 COD report/confirm; 16 overdue/cap tests | Orders. A4–A6, custody and cash review. |
| 17–20 | 17 service profiles/pricing; 18 requests and slot claims; 19 price agreement/reschedule; 20 completion, review and support | Membership and coverage. A7 full journey. |
| 21–24 | 21 plans and promotional grants; 22 grace and expiry gates on all new business; 23 manual renewal and extensions; 24 coupon limits, notices and admin controls | Implement central entitlement interface before enabling real acquisition. A8–A9 including concurrency. |
| 25–30 | 25 cross-role and mobile QA; 26 translations, performance and fixes; 27 restore/rollback rehearsal and CI; 28 deployment if approved or local release; 29 buffer and evidence review; 30 final verification and participant submission decision | A1–A10, security and publication review. Retain evidence of actual outcomes. |

Omit labour board, automatic billing, bulk remittances, PWA install and external notification channels first if time contracts. Keep in-app operational feedback in each workflow as it is built.

The participant deferred mobile number verification to the last integration. Current account workflows use email/password and Google sign-in. MSG91 activation and SMS acceptance are deferred until the participant resumes that work. The deferred integration does not gate current development.
