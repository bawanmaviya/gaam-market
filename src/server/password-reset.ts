import { randomBytes } from "node:crypto";
import { database } from "./mongo";
import { env } from "./environment";
import { tokenHash } from "./verify-email";
import { sendTransactionalEmail } from "./email";
import { passwordHash } from "../lib/password";

export async function requestPasswordReset(email: string) {
  const { users } = await database();
  const token = randomBytes(32).toString("hex");
  const account = await users.updateOne({
    email, passwordHash: { $exists: true }, role: { $ne: "admin" }, status: { $ne: "suspended" },
  }, { $set: { passwordReset: { hash: tokenHash(token), expiresAt: new Date(Date.now() + 30 * 60000) } } });
  if (!account.matchedCount) return;
  await sendTransactionalEmail(email, "Reset your Gaam Market password",
    "Choose a new password within 30 minutes using this link. If you did not request it, you can ignore this email.\n\n" +
    env().APP_ORIGIN + "/reset-password#" + token);
}

export async function resetPassword(token: string, password: string) {
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  const { users } = await database();
  const filter = {
    "passwordReset.hash": tokenHash(token), role: { $ne: "admin" as const }, status: { $ne: "suspended" as const },
    "passwordReset.expiresAt": { $gt: new Date() },
  };
  if (!await users.findOne(filter, { projection: { _id: 1 } })) return null;
  const hash = await passwordHash(password);
  return users.findOneAndUpdate({ ...filter, "passwordReset.expiresAt": { $gt: new Date() } }, {
    $set: { passwordHash: hash, updatedAt: new Date() },
    $unset: { passwordReset: "" }, $inc: { sessionVersion: 1 },
  }, { projection: { email: 1 } });
}
