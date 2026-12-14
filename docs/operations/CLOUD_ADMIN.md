# Cloud administrator access

Run the operator command from a trusted workstation with authorized Atlas access. Use a private environment file outside the repository. Provide the Atlas URI, the target database in both `MONGODB_DB` and `CONFIRM_ADMIN_DB`, and `ADMIN_EMAIL`. The staging database is `gaam_market_preview`. Supply a newly generated password of 20–128 characters as `ADMIN_PASSWORD` and an independently generated random Base32 seed of 32–64 characters as `ADMIN_TOTP_SECRET`. Store the password in a password manager and enroll the seed in the operator's authenticator.

```sh
node --env-file=/private/path/operator.env --import tsx scripts/cloud-admin.ts create
```

Creation requires an unused email address. Sign in through the administrator section of the login form with the password and current authenticator code. For authorized recovery, generate fresh credentials and run the command with `recover` instead of `create`. Recovery targets an existing approved administrator and invalidates prior sessions. Remove the temporary credential file after enrollment and store recovery material according to the operator's access policy.
