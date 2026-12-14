# Gaam Market · Codex Evidence Pack

Gaam Market connects village residents with shops, scheduled deliveries and local service providers. This folder traces the participant’s instructions to the decisions, code and checks produced with Codex. The competition submission is in progress.

| Review question | Evidence |
| --- | --- |
| What did the participant ask Codex to do? | [Original prompt excerpts and outcomes](PROMPTS.md) · [Prompt source log](PROMPT_LOG.md) |
| Who made the decisions? | [Human approvals](HUMAN_APPROVALS.md) · [Decision log](DECISION_LOG.md) · [Architecture decisions](../architecture/decisions/) |
| Where did Codex contribute? | [Task index](EVIDENCE_INDEX.md) · [Session log](SESSION_LOG.md) · [Codex capabilities](CODEX_CAPABILITIES.md) |
| Which models and settings were recorded? | [Model usage](MODEL_USAGE_LOG.md) · [Reasoning effort](REASONING_EFFORT_LOG.md) |
| What was built and tested? | [Phase 1 implementation and tests](stages/04-implementation/BUILD-001.md) · [Hosted integration results](stages/04-implementation/INFRA-001.md) · [Screenshot gallery index](SCREENSHOT_INDEX.md) |
| How does the work map to the challenge? | [Eight-stage mapping](../competition/LIFECYCLE_MAPPING.md) · [Judging criteria](../competition/JUDGING_CRITERIA.md) · [Submission checklist](../competition/SUBMISSION_CHECKLIST.md) |
| Where can I inspect the software? | [Source and setup](../../README.md) · [Commit history](https://github.com/bawanmaviya/gaam-market/commits/main/) · [Live staging site](https://gaam-market.vercel.app/) |

## Current verification scope

The hosted storage test covered upload, owner retrieval, denial for a second signed-in customer, deletion and a subsequent read. The participant received both the SES console test and the hosted app profile test in Gmail Spam. Password-account email verification and password recovery still need end-to-end verification. The stage mapping and submission format await organizer confirmation.

Public prompt excerpts omit private account setup details. Model and reasoning-effort records distinguish recommendations from observed settings. Use the [task template](TASK_EVIDENCE_TEMPLATE.md) to add future evidence and the [capture guidance](SCREENSHOT_INDEX.md) before publishing images.
