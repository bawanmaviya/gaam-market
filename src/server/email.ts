import { SendEmailCommand, SESv2Client } from "@aws-sdk/client-sesv2";
import { env } from "./environment";
import type { User } from "./mongo";

export function canTestStagingEmail(user: User) {
  const settings = env();
  return settings.APP_DATA_ENV === "staging" && user.status !== "suspended" &&
    Boolean(user.emailVerifiedAt && settings.SES_FROM_EMAIL &&
      user.email.toLowerCase() === settings.SES_FROM_EMAIL.toLowerCase());
}

export async function sendTransactionalEmail(to: string, subject: string, text: string) {
  const settings = env();
  const { SES_REGION: region, SES_FROM_EMAIL: from, SES_ACCESS_KEY_ID: accessKeyId,
    SES_SECRET_ACCESS_KEY: secretAccessKey, SES_SESSION_TOKEN: sessionToken } = settings;
  if (!region || !from || !accessKeyId || !secretAccessKey) {
    throw new Error("SES sender configuration is incomplete.");
  }
  const client = new SESv2Client({ region, credentials: { accessKeyId, secretAccessKey, sessionToken } });
  try {
    return await client.send(new SendEmailCommand({
      FromEmailAddress: from,
      Destination: { ToAddresses: [to] },
      ReplyToAddresses: settings.SES_REPLY_TO_EMAIL ? [settings.SES_REPLY_TO_EMAIL] : undefined,
      Content: { Simple: {
        Subject: { Data: subject, Charset: "UTF-8" },
        Body: { Text: { Data: text, Charset: "UTF-8" } },
      } },
    }));
  } finally {
    client.destroy();
  }
}
