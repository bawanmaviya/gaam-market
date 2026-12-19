import { type Collection, MongoClient, ObjectId } from "mongodb";
import { env } from "./environment";
import type { Role, Status } from "../lib/domain";
import type { Order, DeliveryWindow } from "./orders";
export type Product = {
  shopId: ObjectId; name: string; unit: string; pricePaise: number;
  availability: "available" | "unavailable"; version: number; updatedAt: Date; createdAt: Date;
};
export type Review = {
  actor: ObjectId;
  at: Date;
  from: Status;
  to: Status;
  reason: string;
};
export type User = {
  email: string;
  passwordHash?: string;
  passwordReset?: {hash: string; expiresAt: Date};
  sessionVersion?: number;
  codRevision?: number;
  deliveryOrigin?: string;
  verifiedMobile?: string;
  mobileChallenge?: { id: string; number: string; sentAt: Date; expiresAt: Date; attempts: number; ready: boolean };
  googleSubject?: string;
  emailVerifiedAt?: Date;
  emailVerification?: { hash: string; expiresAt: Date };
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
export async function seedDemoLocations(locations: Collection<Place>, now = new Date()) {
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
}

async function connect() {
  const c = env();
  const client = new MongoClient(c.MONGODB_URI, {
    maxPoolSize: 8,
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS: 5000,
    maxIdleTimeMS: 60000,
  });
  try {
    await client.connect();
    const db = client.db(c.MONGODB_DB);
    const users = db.collection<User>("users"),
      locations = db.collection<Place>("locations");
    const sessions = db.collection<{
      hash: string;
      userId: ObjectId;
      sessionVersion?: number;
      expiresAt: Date;
    }>("sessions");
    const limits = db.collection<{
      key: string;
      count: number;
      expiresAt: Date;
    }>("limits");
    const products = db.collection<Product>("products");
    const slots=db.collection<import("./bookings").Slot>("serviceSlots");
    const bookings=db.collection<import("./bookings").Booking>("bookings");
    const orders = db.collection<Order>("orders");
    const windows = db.collection<DeliveryWindow>("deliveryWindows");
    await db.collection("settings").updateOne({key:"pilot"},{$setOnInsert:{key:"pilot",version:0,codLimitPaise:200000,settlementDays:1,shopMonthlyPaise:29900,providerMonthlyPaise:9900,promotionMonths:6,promotionActive:false,graceDays:7,couponUsesPerAccount:1}},{upsert:true});
    await Promise.all([
      slots.createIndex({providerId:1,start:1},{unique:true}),
      bookings.createIndex({providerId:1,start:1},{unique:true,partialFilterExpression:{status:{$in:["requested","accepted","working","finished","completed"]}}}),
      bookings.createIndex({customerId:1,updatedAt:-1}),
      orders.createIndex({customerId:1}, {unique:true, partialFilterExpression:{status:"cart"}}),
      orders.createIndex({"delivery.riderId":1,updatedAt:-1}),
      orders.createIndex({"receipt.windowId":1,status:1}),
      orders.createIndex({shopId:1, status:1, updatedAt:-1}),
      windows.createIndex({origin:1,destination:1,start:1,end:1},{unique:true}),
      products.createIndex({shopId: 1, name: 1, _id: 1}),
      users.createIndex({ email: 1 }, { unique: true }),
      users.createIndex({ "passwordReset.hash": 1 }, { sparse: true, unique: true }),
      users.createIndex({ verifiedMobile: 1 }, { sparse: true, unique: true }),
      users.createIndex({ googleSubject: 1 }, { unique: true, sparse: true }),
      users.createIndex({ role: 1, status: 1 }),
      locations.createIndex({ key: 1 }, { unique: true }),
      sessions.createIndex({ hash: 1 }, { unique: true }),
      sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      limits.createIndex({ key: 1 }, { unique: true }),
      limits.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ]);
    if (c.APP_DATA_ENV === "staging" && c.MONGODB_DB === "gaam_market_preview") {
      await seedDemoLocations(locations);
    }
    return { slots, bookings, client, db, users, locations, sessions, limits, products, orders, windows };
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
