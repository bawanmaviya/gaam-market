import process from "node:process";
import { z } from "zod";

const settings = z.object({
  MONGODB_URI: z.string().regex(/^mongodb(?:\+srv)?:\/\//),
  MONGODB_DB: z.string().regex(/^[\w-]{1,60}$/),
  APP_ORIGIN: z.url(),
  APP_DATA_ENV: z.literal("staging").optional(),
  AUTH_GOOGLE_ID: z.string().optional(),
  AUTH_GOOGLE_SECRET: z.string().optional(),
  AWS_REGION: z.string().optional(),
  AWS_ROLE_ARN: z.string().optional(),
  AWS_ACCESS_KEY_ID: z.string().optional(),
  AWS_SECRET_ACCESS_KEY: z.string().optional(),
  AWS_SESSION_TOKEN: z.string().optional(),
  AWS_S3_BUCKET: z.string().optional(),
  S3_REGION: z.string().optional(),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  S3_SESSION_TOKEN: z.string().optional(),
  SES_FROM_EMAIL: z.email().optional(),
  SES_REGION: z.string().optional(),
  SES_ACCESS_KEY_ID: z.string().optional(),
  SES_SECRET_ACCESS_KEY: z.string().optional(),
  SES_SESSION_TOKEN: z.string().optional(),
  SES_REPLY_TO_EMAIL: z.email().optional(),
  MSG91_AUTH_KEY: z.string().optional(),
  MSG91_OTP_TEMPLATE_ID: z.string().optional(),
  MSG91_SENDER_ID: z.string().optional(),
});

export function env(source: Record<string, string | undefined> = process.env) {
  const parsed = settings.safeParse(Object.fromEntries(
    Object.keys(settings.shape).map(key => [key, source[key]?.trim() || undefined]),
  ));
  if (!parsed.success) {
    const keys = parsed.error.issues.map(issue => issue.path.join("."));
    throw new Error("Missing or invalid server settings: " + keys.join(", "));
  }
  const config = parsed.data;
  const origin = new URL(config.APP_ORIGIN);
  if (origin.origin !== config.APP_ORIGIN || !["http:", "https:"].includes(origin.protocol)) {
    throw new Error("APP_ORIGIN must be an HTTP(S) origin without a path.");
  }
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname);
  if (origin.protocol !== "https:" && (!local || source.VERCEL)) {
    throw new Error("Use HTTPS outside local development.");
  }
  const cloud = config.MONGODB_URI.startsWith("mongodb+srv://");
  if (cloud || source.VERCEL) {
    let target = "dev";
    if (source.VERCEL_ENV === "production") {
      target = config.APP_DATA_ENV === "staging" ? "preview" : "prod";
    } else if (source.VERCEL_ENV === "preview") {
      target = "preview";
    }
    if (!cloud || config.MONGODB_DB !== "gaam_market_" + target) {
      throw new Error("Use the dedicated Atlas database for this environment.");
    }
  }
  return config;
}
