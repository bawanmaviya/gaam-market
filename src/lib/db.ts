import { MongoClient, ObjectId } from "mongodb";
import { z } from "zod";
import type { Role, Status } from "./domain";
export type Review = {
  actor: ObjectId;
  at: Date;
  from: Status;
  to: Status;
  reason: string;
};
export type User = {
  email: string;
  passwordHash: string;
  role: Role;
  status: Status;
  name: string;
  location: string;
  details: Record<string, string>;
  createdAt: Date;
  updatedAt: Date;
  version: number;
  reviews: Review[];
  totpSecret?: string;
  lastTotpStep?: number;
};
export type Place = {
  name: string;
  state: string;
  district: string;
  taluka: string;
  kind: "City" | "Village";
  pin: string;
  active: boolean;
  demo: boolean;
  key: string;
  createdAt: Date;
  updatedAt: Date;
};
export const placeKey = (
  p: Pick<Place, "state" | "district" | "taluka" | "kind" | "name">,
) =>
  [p.state, p.district, p.taluka, p.kind, p.name]
    .map((x) => x.trim().toLowerCase())
    .join("|");
const config = z.object({
  MONGODB_URI: z.string().regex(/^mongodb(\+srv)?:\/\//),
  MONGODB_DB: z.string().regex(/^[\w-]{1,60}$/),
  APP_ORIGIN: z.url(),
});
export function env() {
  const v = config.parse(process.env);
  const url = new URL(v.APP_ORIGIN);
  if (
    url.origin !== v.APP_ORIGIN ||
    !["https:", "http:"].includes(url.protocol)
  )
    throw Error(
      "Set APP_ORIGIN to the public origin without a trailing slash.",
    );
  if (
    process.env.NODE_ENV === "production" &&
    url.protocol !== "https:" &&
    !["localhost", "127.0.0.1"].includes(url.hostname)
  )
    throw Error("HTTPS required.");
  return v;
}
async function connect() {
  const c = env();
  const client = new MongoClient(c.MONGODB_URI, {
    maxPoolSize: 8,
    serverSelectionTimeoutMS: 5000,
  });
  try {
    await client.connect();
    const db = client.db(c.MONGODB_DB);
    const users = db.collection<User>("users"),
      locations = db.collection<Place>("locations");
    const sessions = db.collection<{
      hash: string;
      userId: ObjectId;
      expiresAt: Date;
    }>("sessions");
    const limits = db.collection<{
      key: string;
      count: number;
      expiresAt: Date;
    }>("limits");
    await Promise.all([
      users.createIndex({ email: 1 }, { unique: true }),
      users.createIndex({ role: 1, status: 1 }),
      locations.createIndex({ key: 1 }, { unique: true }),
      sessions.createIndex({ hash: 1 }, { unique: true }),
      sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      limits.createIndex({ key: 1 }, { unique: true }),
      limits.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ]);
    return { db, users, locations, sessions, limits };
  } catch (e) {
    await client.close();
    throw e;
  }
}
const state = globalThis as typeof globalThis & {
  gaamDb?: ReturnType<typeof connect>;
};
export function database() {
  return (state.gaamDb ??= connect().catch((e) => {
    state.gaamDb = undefined;
    throw e;
  }));
}
