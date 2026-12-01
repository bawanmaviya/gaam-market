# Security

Store local secrets in environment variables or approved secret stores. Add a safe .env.example when the environment contract is known. Enforce authorization server-side and review dependency vulnerabilities. Use synthetic data in tests.

Before publication, review current files and Git history for credentials, private certificates and backups. Review evidence, screenshots and test data for personal information, authentication material and internal details. Verify dependency licences and third-party asset rights. If a credential was committed, notify the participant promptly, rotate the credential and coordinate repository remediation. A working-tree deletion leaves earlier commits intact.

Private reporting contact is pending participant selection.

## Marketplace controls proposed for review

Use parameterized queries, schema validation and server-computed totals. Normalize phone numbers, limit OTP sends and guesses per phone and network, apply resend cooldowns and avoid account enumeration. Redact phones, codes, session tokens, document URLs and precise addresses from logs. Rotate sessions at login and privilege changes. Never log proof codes or allow a shared admin password.

Only approved operators can inspect commercial verification. Prefer a verification outcome and expiry over storing an ID copy. For required uploads restrict content type by decoded bytes, size and dimensions, quarantine and scan, strip image metadata, generate random keys, and provide signed, time-limited reviewer URLs. Publish only reviewed storefront derivatives. Minimize retention and audit access. Keep private buckets and business tables inaccessible to public client credentials. Use restricted DB users, secret stores, encrypted backups, restore drills and dependency checks.
