# Pilot risk register

| Risk / area | Likelihood / severity | Prevent | Recover | Verify |
|---|---|---|---|---|
| Repeat checkout, stale stock or price | High/high | Request key, snapshot and seller confirmation | Refetch receipt or invite consented reorder | Parallel retry and changed quote |
| Two claims, oversize or missed route | Medium/high | Conditional claim, rider capacity counter, server cutoff | Release before pickup, notify next window | Race admin and rider at cutoff |
| Failed delivery, wrong PIN or damage | Medium/high | Authenticated shop handover, PIN limits and custody record | Return to shop or supervised transfer | Replay PIN and failed delivery |
| COD nonpayment, duplicate confirmation | High/high | Outstanding cap, due date, shop-only receipt and unique event | Freeze new COD as configured; investigate, preserve prepaid | Race claims at balance limit and confirm twice |
| Fake direct UPI or swapped shop QR | Medium/high | Verified recipient, step-up on QR change, manual bank check | Freeze QR, investigate, contact customer | Screenshot-only claim stays pending |
| Slot collision, extra charge or unsafe job | Medium/high | Atomic block claims, approval of amount, minimum role checks | Reschedule, dispute or pause visit | Overlap, failed move and changed fee |
| Coupon exhaustion or expiry bypass | Medium/high | Transactional counters and live entitlement check | Disable coupon prospectively, audit correction | Final-use race, end instant, wrong role/cohort/zone |
| OTP abuse, role escalation or exposed evidence | Medium/high | Throttling, MFA, ownership checks, private signed uploads | Revoke, quarantine and audit | Cross-owner matrix, expired URL and compromised session |
| Promotion fails to convert | High/high | Show post-promo price before signup, track paid renewals | Adjust pricing or extend access deliberately | Cohort retention interviews and receipts |
| Credit exhaustion, restore failure or DB limits | Medium/high | Budgets, bounded pools, capped media and tested backups | Restore/reconcile on separate cluster, resize after approval | Load test, restore and cost sensitivity |
| Rider injury, legal exposure or refused returns | Medium/high | Category restrictions, permits/insurance review and clear complaint process | Pause unsafe activity, document incident | Tabletop failed handover and grievance |
| Missed expiry reminders | Medium/medium | Calculate state independently of notification; dedupe reminders | Dashboard banner and admin replay | Disable scheduler across grace boundary |
