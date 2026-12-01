# Reasoning-effort selection

Use lower effort for routine documentation or small changes, medium for standard feature work and routine debugging, higher for architecture, security, financial logic or concurrency, and the highest available setting selectively for critical, difficult work such as reconciliation or cross-module data consistency.

Use only settings available in the participant's environment. When Codex cannot change a setting, recommend a setting before significant work so the participant can select it. Record recommended and actual settings separately in [model usage](MODEL_USAGE_LOG.md), with the observed verification source in the task record. Log changes with their reasons and observed outcomes.

For the substantive PLAN-001 pass, recommended high before starting. The actual setting requires participant confirmation. The runtime identifies the model in the model log.

PLAN-002 recommended higher effort for concurrency, settlement and entitlement changes. Actual selection requires participant confirmation.

BUILD-001 involved high-complexity access control and local integration testing. Actual reasoning effort was not available for verification.
