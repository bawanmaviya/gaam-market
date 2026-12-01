# Server command contracts

All paths below are under /api/v1. GET lists are cursor-paginated. Validate enums, sizes, amounts and object relationships against the server schema. Ignore client role and actor IDs. Require an idempotency key on checkout, assignment acceptance, completion and money commands. Compare submitted version for mutable resources.

| Command | Actor and precondition | Outcome |
|---|---|---|
| POST /session/challenge and /verify | Public phone, attempt budget | Generic challenge response, authenticated session after proof |
| POST /me/active-role and /applications | Authenticated owner of membership | Approved dashboard or application status |
| GET /discover?zone=&q= | Public zone | Eligible public listings only |
| POST /orders | Customer, one-shop cart, accepted server quote | 201 with snapshot, receipt, cutoff/window. Replay returns original. |
| POST /orders/{id}/cancel | Customer before agreed cutoff/state | Release reservation and record reason |
| POST /shop-orders/{id}/accept, /reject, /prepare, /ready | Owning approved shop and expected state | Transition, append history and notify |
| POST /trips/{id}/assignments, /parcels | Admin, eligible partner/route/capacity | Offer or reserve slot |
| POST /assignments/{id}/accept or /decline | Offered rider, current version | One trip owner or conflict |
| POST /parcels/{id}/pickup, /deliver, /fail | Assigned rider, required custody proof | Handover, receipt or exception |
| POST /bookings and /bookings/{id}/{action} | Customer requests/confirms, provider accepts/arrives/starts/completes own job | Checked state and availability, history and notification |
| POST /bookings/{id}/review | Customer on closed booking | One moderated review |
| POST /admin/applications/{id}/decision, /admin/cash-handovers | MFA admin, reason and evidence | Audited role decision or receipt reconciliation |
| POST /cases and GET /notifications | Participant owns subject or recipient | Scoped support thread or inbox |

Respond with stable error code, translated safe message, field errors and request ID. Use 401 for expired authentication, 403 for forbidden roles, 404 for invisible resources, 409 for stale price/state/slot, 422 for field errors and 429 for throttling. Preserve safe form input, fetch canonical state after disconnect. Log correlation IDs with redacted metadata.

**Settlement and notifications.** Separate due, collected, handed-over, reconciled and disputed cash. Delivery records the rider's receivable balance; a counted handover reduces it. Provider-direct cash is separately acknowledged by customer and provider. Freeze disputed allocations. Admin resolves with a reason, paired reversal/adjustment and actual transfer reference if applicable. Never infer settlement from delivery. Future online flow creates pending order/payment first, verifies signature, amount, currency, account and provider status on server, deduplicates event IDs, reconciles orphaned successes and explicitly records refunds. A client redirect only refreshes status. [Razorpay webhook guidance](https://razorpay.com/docs/webhooks/validate-test/)

Write recipient-specific in-app notices on the same transaction as order acceptance/rejection, readiness, assignment, pickup, delay/failure, delivery, booking decisions, completion and money events. Later external adapters consume an outbox with bounded retries, backoff and operator replay keyed by recipient/event/channel.
