import { createHash } from "node:crypto";
import { MongoServerError, ObjectId, type WithId } from "mongodb";
import { z } from "zod";
import { database, type User } from "./mongo";

export type Line = {productId: ObjectId; quantity: number};
export type Order = {
  customerId: ObjectId; shopId: ObjectId; lines: Line[]; version: number;
  status: "cart" | "requested" | "confirmed" | "declined";
  createdAt: Date; updatedAt: Date;
  payment?: import("./payments").Payment;
  deliveryHistory?: import("./deliveries").Delivery[];
  moneyEvents?: import("./payments").MoneyEvent[];
  delivery?: import("./deliveries").Delivery;
  receipt?: {items: {name: string; unit: string; pricePaise: number; quantity: number}[];
    shopName: string; subtotal: number; fee: number; payout: number; windowId: ObjectId;
    start: Date; end: Date; address: string; destination: string};
};
export type DeliveryWindow = {
  origin: string; destination: string; cutoff: Date; start: Date; end: Date;
  remaining: number; capacity: number; fee: number; payout: number; createdBy: ObjectId;
};
export class OrderError extends Error {}
export const showWindow = (date: Date) => date.toLocaleString("en-IN", {
  timeZone:"Asia/Kolkata", day:"numeric", month:"short", hour:"numeric", minute:"2-digit",
});
const objectId = z.string().regex(/^[a-f0-9]{24}$/, "Invalid reference.").transform(s => new ObjectId(s));
const versionNumber = z.string().regex(/^\d{1,9}$/).transform(Number);
const publicCustomer = (user: WithId<User>) => user.role === "customer" && user.status === "approved";

export async function createWindow(user: WithId<User>, data: Record<string,string>) {
  if (user.role !== "admin" || user.status !== "approved") throw new OrderError("Administrator approval required.");
  const origin = objectId.parse(data.origin), destination = objectId.parse(data.destination);
  const db = await database();
  if (origin.equals(destination) || await db.locations.countDocuments({_id:{$in:[origin,destination]},active:true}) !== 2)
    throw new OrderError("Choose two different active locations.");
  const localTime = z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/).transform(s=>new Date(s + ":00+05:30"));
  const cutoff = localTime.parse(data.cutoff), start = localTime.parse(data.start), end = localTime.parse(data.end);
  if (!(cutoff.getTime() > Date.now() && start >= cutoff && end > start)) throw new OrderError("Use a future cutoff followed by a delivery window.");
  const money = z.string().regex(/^\d{1,5}(\.\d{1,2})?$/).transform(s=>Math.round(Number(s)*100));
  const fee = money.parse(data.fee), payout = money.parse(data.payout);
  const capacity = z.string().regex(/^[1-9]\d{0,3}$/).transform(Number).parse(data.capacity);
  try {
    await db.windows.insertOne({origin:data.origin,destination:data.destination,start,end,cutoff,fee,payout,capacity,remaining:capacity,createdBy:user._id});
  } catch(e) {
    if (e instanceof MongoServerError && e.code === 11000) throw new OrderError("This route window already exists.");
    throw e;
  }
}

export async function setQuantity(user: WithId<User>, data: Record<string,string>) {
  if (!publicCustomer(user)) throw new OrderError("An active customer account is required.");
  const db = await database();
  const shopId = objectId.parse(data.shopId), productId = objectId.parse(data.productId);
  const quantity = z.string().regex(/^\d{1,2}$/, "Choose 0 to 99 units.").transform(Number).parse(data.quantity);
  const version = versionNumber.parse(data.version);
  const cart = await db.orders.findOne({customerId: user._id, status: "cart"});
  if (cart && !cart.shopId.equals(shopId)) throw new OrderError("Finish or clear your current shop cart first.");
  if (data.cartId !== (cart?._id.toString() ?? "") || version !== (cart?.version ?? 0)) throw new OrderError("Your cart changed. Refresh to continue.");
  if (quantity && (!await db.users.findOne({_id: shopId, role: "shop", status: "approved"}) ||
      !await db.products.findOne({_id: productId, shopId, availability: "available"}))) throw new OrderError("Item unavailable.");
  const lines = (cart?.lines ?? []).filter(line => !line.productId.equals(productId));
  if (quantity) lines.push({productId, quantity});
  if (lines.length > 50) throw new OrderError("Choose up to 50 different products.");
  const now = new Date();
  if (!cart) {
    if (!lines.length) return;
    try {
      await db.orders.insertOne({customerId:user._id, shopId, status:"cart", version:1, lines, createdAt:now, updatedAt:now});
    } catch (e) {
      if (e instanceof MongoServerError && e.code === 11000) throw new OrderError("Your cart changed. Refresh to continue.");
      throw e;
    }
  } else {
    const key = {_id: cart._id, customerId: user._id, status: "cart" as const, version};
    const changed = lines.length ? (await db.orders.updateOne(key, {$set:{lines, updatedAt:now}, $inc:{version:1}})).modifiedCount :
      (await db.orders.deleteOne(key)).deletedCount;
    if (!changed) throw new OrderError("Your cart changed. Refresh to continue.");
  }
}

export async function quote(cart: Order, session?: import("mongodb").ClientSession) {
  const db = await database();
  const products = await db.products.find({shopId: cart.shopId, _id: {$in: cart.lines.map(l=>l.productId)}}, {session}).toArray();
  const items = cart.lines.map(line => {
    const p = products.find(p=>p._id.equals(line.productId));
    return {id: line.productId.toHexString(), name: p?.name ?? "Removed product", unit:p?.unit ?? "",
      pricePaise: p?.pricePaise ?? 0, available:p?.availability === "available", quantity:line.quantity};
  });
  return {items, subtotal:items.reduce((sum,i)=>sum+i.quantity*i.pricePaise,0),
    signature:createHash("sha256").update(JSON.stringify(items)).digest("hex")};
}

export async function checkout(user: WithId<User>, data: Record<string,string>) {
  if (!publicCustomer(user)) throw new OrderError("An active customer account is required.");
  const db = await database(), id = objectId.parse(data.id), slotId = objectId.parse(data.window);
  await db.client.withSession(session => session.withTransaction(async () => {
    const cart = await db.orders.findOne({_id:id, customerId:user._id}, {session});
    if (!cart) throw new OrderError("Cart unavailable.");
    if (cart.status !== "cart") return;
    const buyer = await db.users.findOne({_id:user._id, role:"customer", status:"approved"}, {session});
    const shop = await db.users.findOne({_id:cart.shopId, role:"shop", status:"approved"}, {session});
    if (!shop || !buyer?.details.address) throw new OrderError("Check the shop and your delivery address.");
    const locations = [shop.location, buyer.location].map(s=>objectId.parse(s));
    const count = await db.locations.countDocuments({_id:{$in:locations},active:true},{session});
    if (count !== new Set([shop.location,buyer.location]).size) throw new OrderError("Delivery location unavailable.");
    const q = await quote(cart, session);
    if (q.signature !== data.quote || !q.items.every(i=>i.available)) throw new OrderError("Your cart changed. Review the items and prices again.");
    const now = new Date();
    const slot = await db.windows.findOneAndUpdate({_id:slotId, origin:shop.location, destination:buyer.location,
      cutoff:{$gt:now}, remaining:{$gt:0}}, {$inc:{remaining:-1}}, {session});
    if (!slot) throw new OrderError("This window is full or closed. Choose another window.");
    await db.orders.updateOne({_id:id, status:"cart"}, {$set:{status:"requested", updatedAt:now, payment:{method:z.enum(["cod","shop"]).parse(data.payment??"cod"),state:"unpaid"},
      receipt:{items:q.items.map(i=>({name:i.name,unit:i.unit,pricePaise:i.pricePaise,quantity:i.quantity})),
        subtotal:q.subtotal, shopName:shop.details.shopName, fee:slot.fee, payout:slot.payout, windowId:slotId,
        start:slot.start,end:slot.end,address:buyer.details.address,destination:buyer.location}}, $inc:{version:1}}, {session});
  }));
}

export async function decideOrder(user: WithId<User>, data: Record<string,string>) {
  if (user.role !== "shop" || user.status !== "approved") throw new OrderError("Shop approval required.");
  const decision = z.enum(["confirmed","declined"]).parse(data.decision);
  const db = await database(), id = objectId.parse(data.id);
  await db.client.withSession(session=>session.withTransaction(async()=>{
    const order = await db.orders.findOneAndUpdate({_id:id, shopId:user._id, status:"requested"},
      {$set:{status:decision,updatedAt:new Date()},$inc:{version:1}},{session});
    if (!order) throw new OrderError("This request is no longer awaiting confirmation.");
    if (decision === "declined" && order.receipt) await db.windows.updateOne({_id:order.receipt.windowId},{$inc:{remaining:1}},{session});
  }));
}
