# Release proposal

One Vercel Next.js project with server-only Atlas, identity and S3 credentials. Keep preview fixtures and credentials isolated from production. Use region-appropriate Vercel Functions and a bounded database pool. Build indexes and validators before enabling writes. Verify access, uploads, direct payment, COD, booking, coupon and expiry flows against the release. Roll back to a compatible build and restore data independently when needed. Obtain approval before paid provisioning or public deployment.

## Hosted development verification

The participant selected one online environment for live integration acceptance. Use a stable restricted Vercel staging URL, an Atlas database scoped to that environment, Google OAuth with the exact hosted callback, and dedicated AWS development resources. Use approved test recipients for SES and MSG91. Record the release commit, provider response category, observed result and cleanup for each check. Keep routine lint, type and unit checks independent of network access. Run the live provider journey once per relevant change, without requiring a duplicate localhost walkthrough.

Keep the existing S3 policy. For hosted access attach it to a narrowly trusted AWS IAM role for the selected Vercel team, project and environment. Configure the SDK to exchange the Vercel OIDC token for temporary role credentials before testing. The previous local IAM-user setup is optional and unnecessary for this hosted workflow. Confirm private GitHub destination before push and confirm any new paid plan separately.
