# Development S3 setup

Use a dedicated general-purpose development bucket in Asia Pacific (Mumbai), ap-south-1. Confirm AWS Billing → Credits shows S3 as an eligible service, the remaining balance, expiry and account. At an illustrative $0.025/GB-month, 1 GB stored is about $0.025/month before requests, transfer, taxes or retained versions. Recheck regional rates. A small upload/read/delete probe incurs request usage. AWS bills uncovered or post-expiry usage at applicable rates. [S3 pricing](https://aws.amazon.com/s3/pricing/) · [Credit terms](https://aws.amazon.com/awscredits/)

1. In the [S3 console](https://console.aws.amazon.com/s3/home?region=ap-south-1), choose General purpose buckets → Create bucket, select Mumbai and a globally unique name. Keep all four Block Public Access controls enabled, Object Ownership set to Bucket owner enforced, ACLs disabled and default SSE-S3 encryption. For this disposable development bucket leave versioning disabled if deletion must remove the test object immediately. If your organization requires versioning, review noncurrent-version retention and expiry costs.
2. In the [IAM console](https://console.aws.amazon.com/iam/home), attach the following inline permissions to a dedicated application role or development identity. Replace BUCKET with the exact bucket name. Use an IAM Identity Center profile with short-lived credentials where available. For a dedicated local IAM user without console access, create a narrowly scoped access key, rotate by testing its replacement and disabling/deleting the old key. Never use a root key. Reuse no credentials from another production app.
3. Configure AWS_REGION=ap-south-1 and AWS_S3_BUCKET in .env.local. For SSO, set AWS_PROFILE to your authenticated SDK profile and refresh with aws sso login --profile PROFILE. Alternatively enter AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY privately, plus AWS_SESSION_TOKEN for temporary credentials. Avoid mixing credential sources. For deployment use a separate role and bucket per environment; assess Vercel OIDC before issuing static production keys. [Vercel AWS federation](https://vercel.com/docs/oidc/aws)
4. Browser requests go to authenticated Next.js handlers. Small uploads are limited to 3 MiB, decoded and re-encoded on the server. S3 CORS rules, public access, presigned upload URLs and CloudFront are unnecessary for this path. A future direct-upload flow would need narrowly constrained presigning and validation before publishing. The media prefix holds ordinary photos. Identity documents require a separate restricted purpose, prefix, permissions and retention policy before use.
5. After configuration restart the app and verify one small harmless image upload, owner retrieval, cross-account denial, deletion and subsequent absence. Confirm cleanup. Access to an SDK or a successful local image test alone does not verify the bucket.

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": ["s3:PutObject", "s3:GetObject", "s3:DeleteObject"],
    "Resource": "arn:aws:s3:::BUCKET/gaam-dev/media/*"
  }]
}
```

The app lists each owner's files using MongoDB metadata, so it does not need bucket listing or account-wide S3 permissions. Keep lifecycle rules for unfinished multipart uploads if those are introduced later. Ordinary single-part image uploads need no multipart cleanup rule.

### Hosted staging

Use the Vercel team issuer and its default team audience. In AWS IAM, configure a web identity role with exact audience and subject conditions for the team, project and deployment environment. Attach the object-prefix policy above. Set AWS_ROLE_ARN, AWS_S3_BUCKET and the bucket's AWS_REGION for the stable staging site's Production target. The server uses the Vercel OIDC credential provider for temporary AWS credentials. Verify upload, owner read, cross-account denial and deletion through the staging app.

For staging with an existing bucket-scoped application access key, set S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY as Sensitive variables on Vercel. Temporary credentials also require S3_SESSION_TOKEN. Set AWS_S3_BUCKET to the bucket name and S3_REGION to its actual region. Explicit S3 credentials take priority over OIDC. The AWS console URL is for operators. Photo operations use signed server-side SDK requests with the existing owner checks.
