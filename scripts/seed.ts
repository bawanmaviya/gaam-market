import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { database, placeKey } from "../src/server/mongo";
import { env } from "../src/server/environment";
import { passwordHash } from "../src/lib/password";
import { newSecret } from "./totp";
async function main() {
  const config = env();
  if (
    process.env.NODE_ENV === "production" ||
    !/^mongodb:\/\/(127\.0\.0\.1|localhost):\d+(?:\/|$)/.test(
      config.MONGODB_URI,
    ) ||
    config.MONGODB_URI.includes(",")
  )
    throw Error("Seed requires a loopback development database.");
  const operatorFile = config.MONGODB_DB === "gaam_market_test" ? ".local/admin-test.json" : ".local/admin.json";
  const { db, locations, users } = await database(),
    now = new Date();
  for (const [name, kind, pin] of [
    ["Gadha", "Village", "383001"],
    ["Himatnagar", "City", "383001"],
  ] as const) {
    const p = {
      state: "Gujarat",
      district: "Sabarkantha",
      taluka: "Himatnagar",
      name,
      kind,
      pin,
      active: true,
      demo: true,
      createdAt: now,
      updatedAt: now,
    };
    await locations.updateOne(
      { key: placeKey(p) },
      { $setOnInsert: { ...p, key: placeKey(p) } },
      { upsert: true },
    );
  }
  await db
    .collection("settings")
    .updateOne(
      { key: "pilot" },
      {
        $setOnInsert: {
          key: "pilot",
          currency: "INR",
          timeZone: "Asia/Kolkata",
          routeExamples: [3000, 4000].map((fee) => ({
            feePaise: fee,
            payoutPaise: fee,
          })),
          codLimitPaise: 200000,
          settlementDays: 1,
          shopMonthlyPaise: 29900,
          providerMonthlyPaise: 9900,
          promotionActive: false,
          promotionMonths: 6,
          graceDays: 7,
          couponUsesPerAccount: 1,
          createdAt: now,
        },
      },
      { upsert: true },
    );
  const email = "operator@gaam.test";
  if (!(await users.findOne({ email }))) {
    const password = randomBytes(24).toString("base64url"),
      totpSecret = newSecret();
    await mkdir(".local", { recursive: true });
    await writeFile(
      operatorFile,
      JSON.stringify({ email, password, totpSecret }, null, 2),
      { flag: "wx", mode: 0o600 },
    );
    await users.insertOne({
      email,
      passwordHash: await passwordHash(password),
      totpSecret,
      role: "admin",
      status: "approved",
      name: "Demo operator",
      location: "",
      details: {},
      reviews: [],
      version: 1,
      createdAt: now,
      updatedAt: now,
    });
  }
  console.log(
    "Demo locations, pilot settings and local operator ready. Private operator credentials are in the ignored .local directory.",
  );
}
main()
  .then(() => process.exit(0))
  .catch(() => {
    console.error("Local seed failed. Check loopback configuration, database availability and private operator setup.");
    process.exit(1);
  });
