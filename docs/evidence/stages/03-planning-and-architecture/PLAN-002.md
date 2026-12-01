# PLAN-002 — Human-led marketplace revision

2026-12-01. Provisional understanding, requirements and architecture stages. Source: owner's attached “Project Revision: Simplify Village Marketplace Business Model, Architecture and Operations”, sections 1–39. Historical proposal at commit 382b347. Planning revision ready for review.

| Previous proposal or open option | Owner direction and revised recommendation |
|---|---|
| Render Node host, managed PostgreSQL/auth/storage | Next.js already contained the backend. Host it on Vercel, propose Atlas after comparing consistency/cost and owner experience; use S3 selectively. |
| Parent/suborders, dated trip assignments, separate custody aggregates | Independent single-shop orders on a configured route, per-order claim, simple shop handover and delivery PIN. Ordinary packaging. |
| Cash journals, admin handover, possible percentage commissions and payout automation | Direct payments, fixed route fee and rider earnings, per-order shop-confirmed COD settlement. |
| Subscriptions deferred | Fixed role-specific subscriptions, free campaigns/trials, coupons, expiry/grace and manual renewal in core scope. |
| Fixed-price service slots only, elaborate service statuses | Provider sets pricing basis, customer agrees amount, simple direct booking with limited states. Defer multi-worker job board. |
| Optional online payments and multiple notification vendors | Direct UPI/COD, in-app notices, optional SES. Evaluate gateway for membership renewals later. |
| Illustrative $32 base | Scenarios include OTP, backups, images and domain, with and without eligible credits. Grant terms remain unverified. |

Codex read the full revision, compared existing documents and ADRs, checked official provider pricing and regulatory sources, rewrote the active plan and reviewed Git changes. Runtime model gpt-6.2-astra. Actual effort: Not automatically available. Requires participant confirmation. Higher effort recommended for concurrent claims, cash exposure, coupon use and entitlement cutoffs. No market interviews, infrastructure provisioning or application tests. Document checks are recorded in [test results](../../../testing/TEST_RESULTS.md). The participant directs the business model; the concrete schema, hosting tier, cost assumptions, pilot limits and rollout await approval. See [revised architecture](../../../architecture/SYSTEM_ARCHITECTURE.md), [ADRs](../../../architecture/decisions/ADR-005.md) and [approval register](../../HUMAN_APPROVALS.md).

## Files changed

M indicates a revised file. ?? indicates a newly authored file before staging.

- `M CHANGELOG.md`
- `M README.md`
- `M docs/architecture/API_DESIGN.md`
- `M docs/architecture/DATABASE_DESIGN.md`
- `M docs/architecture/ROLE_PERMISSIONS.md`
- `M docs/architecture/SYSTEM_ARCHITECTURE.md`
- `M docs/architecture/USER_FLOWS.md`
- `M docs/architecture/decisions/ADR-001.md`
- `M docs/architecture/decisions/ADR-002.md`
- `M docs/architecture/decisions/ADR-003.md`
- `M docs/competition/COMPETITION_PROGRESS.md`
- `M docs/competition/JUDGING_CRITERIA.md`
- `M docs/engineering/DEVELOPMENT_ROADMAP.md`
- `M docs/engineering/RISK_REGISTER.md`
- `M docs/engineering/TASK_TRACKER.md`
- `M docs/evidence/CODEX_CAPABILITIES.md`
- `M docs/evidence/DECISION_LOG.md`
- `M docs/evidence/EVIDENCE_INDEX.md`
- `M docs/evidence/HUMAN_APPROVALS.md`
- `M docs/evidence/MODEL_USAGE_LOG.md`
- `M docs/evidence/PROMPT_LOG.md`
- `M docs/evidence/REASONING_EFFORT_LOG.md`
- `M docs/evidence/SESSION_LOG.md`
- `M docs/operations/BACKUP_RECOVERY.md`
- `M docs/operations/DEPLOYMENT.md`
- `M docs/operations/MONITORING.md`
- `M docs/product/ACCEPTANCE_CRITERIA.md`
- `M docs/product/BUSINESS_ANALYSIS.md`
- `M docs/product/MVP_SCOPE.md`
- `M docs/product/PRODUCT_REQUIREMENTS.md`
- `M docs/product/UI_UX.md`
- `M docs/product/USER_PERSONAS.md`
- `M docs/product/USER_STORIES.md`
- `M docs/testing/TEST_RESULTS.md`
- `M docs/testing/TEST_STRATEGY.md`
- `?? docs/architecture/decisions/ADR-005.md`
- `?? docs/architecture/decisions/ADR-006.md`
- `?? docs/architecture/decisions/ADR-007.md`
- `?? docs/architecture/decisions/ADR-008.md`
- `?? docs/evidence/stages/03-planning-and-architecture/PLAN-002.md`
- `?? docs/operations/INFRASTRUCTURE_COSTS.md`
- `?? docs/product/SUBSCRIPTIONS.md`
