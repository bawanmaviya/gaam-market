# Project overview

This is an individual competition project. The participant owns the product and approves consequential decisions. Codex assists with delivery and records its contributions. Use the approved scope and architecture once the participant reviews the planning proposal.

## Competition objectives

Use the [lifecycle mapping](docs/competition/LIFECYCLE_MAPPING.md) as the source of truth for stage names and order. Replace provisional activities with exact official stages once verified. Use the [judging criteria](docs/competition/JUDGING_CRITERIA.md) and [submission checklist](docs/competition/SUBMISSION_CHECKLIST.md) to plan a working release, a public repository with meaningful history, this file and a verifiable Codex Evidence Pack. Attribute participant requests, Codex proposals and implementation, and explicit approvals. Prioritize software quality, security and usability.

## Development principles

Understand requirements before implementation. Challenge impractical assumptions and document risks. Prefer simple, maintainable architecture and complete, usable workflows. Protect data integrity, make interfaces responsive and accessible, clearly label realistic synthetic data, and manage infrastructure costs.

## Mandatory workflow

1. Understand the task.
2. Inspect relevant files.
3. Identify dependencies.
4. Identify affected behavior.
5. Assess risks and assumptions.
6. Prepare a concise implementation plan.
7. Implement within the approved scope.
8. Run relevant checks.
9. Review the implementation.
10. Fix discovered issues.
11. Update affected documentation.
12. Record competition evidence.
13. Report the task, lifecycle stage, verifiable model and effort, Codex capabilities, files created and modified, decisions, executed checks and results, limitations, commit status, evidence and next task.

## Coding standards

Follow the agreed stack and naming conventions. Reuse existing components and separate business logic from presentation. Maintain type safety and input validation. Handle errors explicitly. Avoid duplicated code, hardcoded credentials and unnecessary dependencies. Preserve security controls and document unfinished functionality.

## Testing rules

Cover critical behavior with targeted tests. Run applicable lint, type, unit, integration, end-to-end and production build checks. Verify migrations, authentication, authorization, financial calculations, mobile responsiveness and accessibility where applicable. Log actual results and reasons for skipped checks.

## Security rules

Follow [SECURITY.md](SECURITY.md). Keep credentials, tokens, customer data and identity documents out of source control and public evidence. Use environment variables, enforce authorization on the server, review dependencies, protect financial operations and document unresolved risks.

## Git rules

Follow [CONTRIBUTING.md](CONTRIBUTING.md). Use small, meaningful commits based on actual work. Preserve existing work and history. Never fabricate or backdate commits. Force-pushes, history rewrites and publishing require explicit approval.

## Evidence rules

Update relevant records after every significant task. Record observable actions, tools, rationale, outcomes and limitations. Link commits and reviewed artifacts when available. Record the recommended and actual model and effort separately. If actual settings are unavailable, use “Not automatically available. Requires participant confirmation.” Record concise decisions and engineering rationale. Preserve genuine prompts and session records privately where they contain sensitive information.

## Approval rules

Ask the participant before major architecture changes, stack changes, feature removal, expensive external services, public publishing, production infrastructure deployment, payment rule changes, destructive database operations and significant business model changes. Routine implementation and tests may proceed within the authorized phase.
