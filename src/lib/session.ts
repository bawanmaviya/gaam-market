import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import type { ObjectId } from "mongodb";
import { database, env } from "./db";
import type { Role } from "./domain";
export const digest = (s: string) =>
  createHash("sha256").update(s).digest("hex");
export async function currentUser() {
  const token = (await cookies()).get("gaam_session")?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const db = await database();
  const session = await db.sessions.findOne({
    hash: digest(token),
    expiresAt: { $gt: new Date() },
  });
  if (!session) return null;
  const user = await db.users.findOne({ _id: session.userId });
  return user && (user.sessionVersion ?? 0) === (session.sessionVersion ?? 0) ? user : null;
}
export async function requireRole(role: Role) {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (user.role !== role) redirect("/" + user.role + "/dashboard");
  return user;
}
export async function startSession(id: ObjectId, sessionVersion = 0) {
  const jar = await cookies();
  const db = await database();
  const old = jar.get("gaam_session")?.value;
  if (old) await db.sessions.deleteOne({ hash: digest(old) });
  const token = randomBytes(32).toString("hex"),
    expiresAt = new Date(Date.now() + 8 * 3600000);
  await db.sessions.insertOne({ hash: digest(token), userId: id, expiresAt, sessionVersion });
  jar.set("gaam_session", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env().APP_ORIGIN.startsWith("https:"),
    path: "/",
    expires: expiresAt,
  });
}
export async function logout() {
  const jar = await cookies(),
    token = jar.get("gaam_session")?.value;
  if (token)
    await (await database()).sessions.deleteOne({ hash: digest(token) });
  jar.delete("gaam_session");
}
export async function allowed(bucket: string, limit: number) {
  const db = await database(),
    period = 15 * 60000;
  const key = digest(bucket) + ":" + Math.floor(Date.now() / period);
  const row = await db.limits.findOneAndUpdate(
    { key },
    {
      $inc: { count: 1 },
      $setOnInsert: { expiresAt: new Date(Date.now() + period * 2) },
    },
    { upsert: true, returnDocument: "after" },
  );
  return Boolean(row && row.count <= limit);
}
