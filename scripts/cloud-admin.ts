import { MongoClient } from "mongodb";
import { z } from "zod";
import { passwordHash } from "../src/lib/password";
import type { User } from "../src/server/mongo";

async function main() {
  const { MONGODB_URI, MONGODB_DB, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_TOTP_SECRET } = process.env;
  const mode = process.argv[2];
  if ((mode !== "create" && mode !== "recover") || !MONGODB_URI?.startsWith("mongodb+srv://") ||
      !["gaam_market_preview", "gaam_market_prod"].includes(MONGODB_DB ?? "") ||
      process.env.CONFIRM_ADMIN_DB !== MONGODB_DB) throw Error("Check operator mode and database confirmation.");
  const email = z.email().parse(ADMIN_EMAIL).toLowerCase();
  const hash = await passwordHash(z.string().min(20).max(128).parse(ADMIN_PASSWORD));
  const secret = z.string().regex(/^[A-Z2-7]{32,64}$/).parse(ADMIN_TOTP_SECRET);
  const client = new MongoClient(MONGODB_URI, {serverSelectionTimeoutMS: 8000});
  try {
    const users = client.db(MONGODB_DB).collection<User>("users");
    const now = new Date();
    await users.createIndex({email: 1}, {unique: true});
    if (mode === "create") {
      await users.insertOne({email, passwordHash: hash, totpSecret: secret, role: "admin",
        status: "approved", name: "Marketplace administrator", location: "", details: {},
        createdAt: now, updatedAt: now, version: 1, reviews: []});
    } else {
      const result = await users.updateOne({email, role: "admin", status: "approved"},
        {$set: {passwordHash: hash, totpSecret: secret, updatedAt: now}, $inc: {sessionVersion: 1, version: 1},
          $unset: {lastTotpStep: ""}});
      if (!result.modifiedCount) throw Error("Approved operator account required.");
    }
    console.log("Operator credential operation completed.");
  } finally { await client.close(); }
}

main().catch(() => { console.error("Operator setup failed. Check target, account, credentials and database access."); process.exitCode = 1; });
