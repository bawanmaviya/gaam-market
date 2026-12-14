import { randomBytes, createHash } from "node:crypto";
import type { ObjectId } from "mongodb";
import { database } from "./mongo";
import { env } from "./environment";
import { sendTransactionalEmail } from "./email";

export function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function issueVerification(id: ObjectId, email: string) {
  const token = randomBytes(32).toString("hex");
  const { users } = await database();
  const result = await users.updateOne(
    { _id: id, email, emailVerifiedAt: { $exists: false } },
    { $set: { emailVerification: { hash: tokenHash(token), expiresAt: new Date(Date.now() + 30 * 60000) } } },
  );
  if (!result.matchedCount) return;
  const link = env().APP_ORIGIN + "/verify-email#" + token;
  await sendTransactionalEmail(email, "Verify your Gaam Market email",
    "Open this link in the browser where you signed up and select Verify email. It expires in 30 minutes.\n\n" + link);
}
