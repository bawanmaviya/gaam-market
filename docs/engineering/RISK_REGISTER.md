# Pilot risk register

Likelihood and severity are planning estimates (L/M/H). Validate them with pilot observations. Each recovery must preserve the event history.

| Risk / affected area | Likelihood / severity | Prevention | Recovery | Test or field check |
|---|---|---|---|---|
| Double tap or lost checkout response | H/H | Idempotency key and payload hash, atomic order | Fetch original receipt | Parallel identical requests and timeout after commit |
| Stale stock, rejection or partial basket | H/M | Whole-basket confirmation; conditional reserve for counted stock | Decline, release once and permit reordering | Two buyers, last unit; reject twice |
| Price change, cancellation or wrong tax | M/H | Server quote, effective policy and snapshot; cancel by state | Requote with consent or reverse original entries | Change price mid-checkout; assert totals and rounding |
| Missed cutoff or overloaded trip | H/H | Check cutoff, dimensions, stops and capacity under lock | Notify, obtain new window or cancel | Boundary second and concurrent final parcel |
| Rider no-show or duplicate assignment | M/H | Unique active claim, backup roster | Reassign before pickup; supervised transfer after custody | Two riders accept; dropout before and after pickup |
| Refused COD, failed proof or damaged parcel | M/H | Limits per buyer/rider, sealed pack, single-use proof | Return receipt, suspend disputed allocation, contact support | Wrong/expired/replayed proof and failed return |
| Duplicate receipt, short handover | M/H | Unique journal event, counted cash, independent admin acknowledgement | Outstanding variance and documented adjustment | Replay and short/over amount |
| Online success without order or repeated webhook (later) | M/H | Pending local order first, signed events, deduplication | Reconcile provider reference; refund unmatched funds | Duplicate/out-of-order events, amount mismatch |
| Overlapping jobs, no-shows or unapproved extras | H/M | DB interval exclusion, time buffer, fixed scope, explicit confirmation | Release slot, case or agreed new booking | Race, adjacent slots, unavailable customer, contested job |
| Unauthorized reads, stale roles or leaked IDs | M/H | Scope queries, recheck membership, MFA, private uploads | Revoke, investigate audit trail, expire links | Cross-account/role matrix including revoked user |
| Unsafe delivery/home visit or prohibited goods | M/H | Allowlisted categories, verified adults for commercial pilot, incident contact and coverage review | Stop assignment, safe return/escalation and suspend listing | Tabletop damaged parcel and unsafe visit |
| Low demand or excessive stops | H/H | Trial with known window and shop cluster | Reduce frequency or test staffed collection | Measure contribution and added rider minutes |
| OTP outage, slow network or lost device | M/H | Rate limits, throttled retry, clear pending state | Resume after verification, revoke session via support | Expired OTP, reconnect after commit |
| Private upload or backup exposure | M/H | Isolated bucket, content validation, least privilege, encrypted backup | Quarantine, revoke access and restore in isolated environment | Invalid file, expired URL, restore rehearsal |
| Deadline or translation shortfall | M/H | Early vertical slice, P0 freeze, native-language review | Drop P1, ship verified runnable release | Daily scope check and three-language walkthrough |
