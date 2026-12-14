import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { database } from "../src/server/mongo";
import { env } from "../src/server/environment";
import { resetPassword } from "../src/server/password-reset";
import { tokenHash } from "../src/server/verify-email";
import { matches, passwordHash } from "../src/lib/password";

async function check() {
  if (env().MONGODB_DB !== "gaam_market_dev") throw new Error("Use the development database.");
  const {users} = await database();
  const email = "qa-reset-" + randomUUID() + "@example.invalid";
  const token = randomBytes(32).toString("hex");
  const initial = randomUUID(), replacement = randomUUID(), now = new Date();
  const {insertedId} = await users.insertOne({
    email, role: "customer", status: "approved", name: "Synthetic reset test", location: "",
    details: {}, createdAt: now, updatedAt: now, version: 1, reviews: [],
    passwordHash: await passwordHash(initial), passwordReset: {hash: tokenHash(token), expiresAt: now},
  });
  const fixture = {_id: insertedId, email};
  try {
    assert.equal(await resetPassword(token, replacement), null);
    await users.updateOne(fixture, {$set: {"passwordReset.expiresAt": new Date(Date.now() + 60000)}});
    const results = await Promise.all([resetPassword(token, replacement), resetPassword(token, replacement)]);
    assert.equal(results.filter(Boolean).length, 1);
    assert.equal(await resetPassword(token, replacement), null);
    const user = await users.findOne(fixture);
    assert.equal(user?.sessionVersion, 1);
    assert.equal(user?.passwordReset, undefined);
    assert.ok(await matches(replacement, user?.passwordHash));
    assert.equal(await matches(initial, user?.passwordHash), false);
  } finally {
    assert.equal((await users.deleteOne(fixture)).deletedCount, 1);
  }
}

check().then(() => { console.log("Password reset integration checks passed; fixture removed."); process.exit(0); })
  .catch(error => { console.error("Reset check failed:", error.name); process.exit(1); });
