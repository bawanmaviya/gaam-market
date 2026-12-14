# Gaam Market

**Competition reviewers:** Open the [Codex Evidence Pack](docs/Codex-Evidence-Pack/) for participant prompts, decisions, screenshots, implementation and test results.

An individual GeeksforGeeks × OpenAI Build with Codex entry. The Gadha–Himatnagar product brief is available. Review the [MVP proposal](docs/product/MVP_SCOPE.md), [system architecture](docs/architecture/SYSTEM_ARCHITECTURE.md), [risk register](docs/engineering/RISK_REGISTER.md) and [participant decisions](docs/Codex-Evidence-Pack/HUMAN_APPROVALS.md).

- [Competition requirements](docs/competition/COMPETITION_REQUIREMENTS.md)
- [Progress tracker](docs/competition/COMPETITION_PROGRESS.md)
- [Development roadmap](docs/engineering/DEVELOPMENT_ROADMAP.md)
- [Codex Evidence Pack](docs/Codex-Evidence-Pack/README.md)

## Final README checklist

Add the approved project name and summary, problem and target users, solution and originality, features and screenshots, architecture and stack, installation and environment setup, database setup, tests, deployment and live URL, safe demo access if applicable, lifecycle coverage, Codex usage, known limitations, roadmap and approved licence.

The current human-led revision is PLAN-002. Review [subscription access](docs/product/SUBSCRIPTIONS.md), the [cost scenarios](docs/operations/INFRASTRUCTURE_COSTS.md) and [revision evidence](docs/Codex-Evidence-Pack/stages/03-planning-and-architecture/PLAN-002.md).

## Run Phase 1 locally

Gaam Market is the working name for the participant and location foundation. Install Node.js 22.13+ and npm. In the repository root:

```powershell
npm ci
Copy-Item .env.example .env.local
npm run db:local
```

Leave the database terminal open. First launch downloads a MongoDB Community binary when one is not cached. The single-node replica set binds only to 127.0.0.1:27018 and persists under ignored .local/mongo-data. A local mongod executable can also be supplied via MONGOMS_SYSTEM_BINARY. In a second terminal:

```powershell
npm run db:seed
npm run dev
```

Open http://localhost:3000 (use this hostname to match APP_ORIGIN). Choose one of four public roles at /signup. Register with a synthetic email, a unique password of at least 12 characters and an active location. Registration signs you in immediately. Use /login after signing out. Phase 1 uses email as a login identifier with a salted scrypt password. It does not verify email ownership. Live mobile OTP requires a separately approved provider.

The seed creates two labelled demonstration locations, pilot defaults and a private local operator. Open .local/admin.json privately, enter its email and generated password at /login, and add its totpSecret manually to your authenticator as a time-based six-digit account. Expand Administrator sign-in and enter the current code. The operator can review profiles, inspect decision history, manage locations and edit pilot defaults. Keep the local credential file private. Use the seed only with a development database. Production operator provisioning, verified contact delivery and real-money operations require separate rollout work.

Run npm run lint, npm run typecheck and npm run build. To exercise the built release, use npm start -- --hostname 127.0.0.1 with the local database running. Run npm test against the seeded local server. Playwright uses installed Chrome on Windows or a Playwright Chromium installation; run npx playwright install chromium if needed. Tests add labelled synthetic participants and a location to the local database. Use a dedicated development database name for isolated runs.

The approved hosting target is Vercel with MongoDB Atlas. S3/SES, checkout, delivery, payments, coupons and bookings belong to subsequent feature phases. Phase 1 needs no external provider keys.

## Shop catalogues

Approved shop owners can open Products in their dashboard to add items, edit prices and mark items unavailable. Visitors can browse approved shops and their catalogues at [Shops](https://gaam-market.vercel.app/shops). Cloud operators can follow the [administrator setup and recovery guide](docs/operations/CLOUD_ADMIN.md).
