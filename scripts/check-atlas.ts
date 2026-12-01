import { MongoClient } from "mongodb";
import { env } from "../src/server/environment";

async function check() {
  const config = env();
  if (!config.MONGODB_URI.startsWith("mongodb+srv://") || config.MONGODB_DB !== "gaam_market_dev") {
    throw new Error("Development Atlas configuration required.");
  }
  const client = new MongoClient(config.MONGODB_URI, { maxPoolSize: 1, serverSelectionTimeoutMS: 8000 });
  try {
    const db = client.db(config.MONGODB_DB);
    await db.command({ ping: 1 });
    await db.listCollections({}, { nameOnly: true }).toArray();
    console.log("Atlas ping and development database metadata read succeeded.");
  } finally {
    await client.close();
  }
}
check().catch(() => {
  console.error("Atlas check failed. Check the private URI, database name, credentials, TLS and IP access list.");
  process.exitCode = 1;
});
