import { assertExposure, lockRider, pilotPolicy, settlementDeadline } from "./payments";
import { randomInt } from "node:crypto";
import { ObjectId, type WithId } from "mongodb";
import { z } from "zod";
import { matches, passwordHash } from "../lib/password";
import { database, type User } from "./mongo";
import { OrderError } from "./orders";

export type Delivery = {
  riderId: ObjectId;
  assignedBy: ObjectId;
  assignedAt: Date;
  state: "assigned" | "released by shop" | "picked up" | "delivered" | "failed" | "returned";
  releasedAt?: Date;
  pickedUpAt?: Date;
  deliveredAt?: Date;
  pinHash?: string;
  pinIssuedAt?: Date;
  attempts?: number;
};
const reference = z.string().regex(/^[a-f0-9]{24}$/).transform(value => new ObjectId(value));
export async function deliveryAction(user: WithId<User>, data: Record<string,string>) {
  const db = await database();
  if (user.status !== "approved") throw new OrderError("Account approval required.");
  if (data.step === "route" && user.role === "rider") {
    const origin = reference.parse(data.origin);
    if (origin.toString() === user.location || !await db.locations.findOne({_id:origin,active:true}))
      throw new OrderError("Choose an active pickup location different from your destination.");
    await db.users.updateOne({_id:user._id,role:"rider",status:"approved"},{$set:{deliveryOrigin:data.origin}});
    return;
  }
  const id = reference.parse(data.id);
  const key = {_id:id,status:"confirmed" as const};
  const now = new Date();
  if (data.step === "assign" && (user.role === "admin" || user.role === "rider")) {
    const riderId = user.role === "rider" ? user._id : reference.parse(data.riderId);
    const rider = await db.users.findOne({_id:riderId,role:"rider",status:"approved"});
    const order = await db.orders.findOne(key);
    if (!order?.receipt || !rider?.deliveryOrigin) throw new OrderError("Choose an approved rider with a configured route.");
    const window = await db.windows.findOne({_id:order.receipt.windowId,origin:rider.deliveryOrigin,destination:rider.location,end:{$gt:now}});
    if (!window) throw new OrderError("The order is outside this rider’s route or delivery window.");
    if (!order.payment) throw new OrderError("The customer must choose a payment method for this existing order.");
    if (order.payment?.method==="shop" && order.payment.state!=="shop confirmed") throw new OrderError("The shop must confirm product payment first.");
    await db.client.withSession(session=>session.withTransaction(async()=>{
    if(order.payment?.method==="cod") await assertExposure(riderId,order.receipt!.subtotal,session);
    const result = await db.orders.updateOne({...key,delivery:{$exists:false}},
      {$set:{delivery:{riderId,assignedBy:user._id,assignedAt:now,state:"assigned"},updatedAt:now}},{session});
    if (!result.modifiedCount) throw new OrderError("This order is already assigned. Refresh your deliveries.");
    }));
    return;
  }
  const owned = {...key,"delivery.riderId":user._id};
  let changed;
  if (data.step === "release" && user.role === "rider") {
    changed = await db.orders.updateOne({...owned,"delivery.state":"assigned"},{$unset:{delivery:""},$set:{updatedAt:now}});
  } else if (data.step === "handover" && user.role === "shop") {
    changed = await db.orders.updateOne({...key,shopId:user._id,"delivery.riderId":reference.parse(data.riderId),"delivery.state":"assigned"},
      {$set:{"delivery.state":"released by shop","delivery.releasedAt":now,updatedAt:now}});
  } else if (data.step === "pickup" && user.role === "rider") {
    changed = await db.orders.updateOne({...owned,"delivery.state":"released by shop"},
      {$set:{"delivery.state":"picked up","delivery.pickedUpAt":now,updatedAt:now}});
  } else if (data.step === "pin" && user.role === "customer") {
    const pin = randomInt(100000,1000000).toString();
    const pinHash = await passwordHash(pin);
    changed = await db.orders.updateOne({...key,customerId:user._id,"delivery.state":"picked up",
      $or:[{"delivery.pinIssuedAt":{$exists:false}},{"delivery.pinIssuedAt":{$lte:new Date(+now-60000)}}]},
      {$set:{"delivery.pinHash":pinHash,"delivery.pinIssuedAt":now,"delivery.attempts":0}});
    if (changed.modifiedCount) return pin;
    throw new OrderError("Request a new code after pickup. Allow one minute between codes.");
  } else if (data.step === "deliver" && user.role === "rider") {
    const pin = z.string().regex(/^\d{6}$/, "Enter the six-digit handover code.").parse(data.pin);
    const proof = await db.orders.findOneAndUpdate({...owned,"delivery.state":"picked up","delivery.attempts":{$lt:5},
      "delivery.pinIssuedAt":{$gt:new Date(+now-15*60000)},"receipt.start":{$lte:now}},
      {$inc:{"delivery.attempts":1}},{projection:{"delivery.pinHash":1}});
    const hash = proof?.delivery?.pinHash;
    if (!hash || !await matches(pin,hash)) throw new OrderError("Check the delivery window and code. The customer can request a new code.");
    await db.client.withSession(session=>session.withTransaction(async()=>{
    const order=await db.orders.findOne({...owned,"delivery.state":"picked up","delivery.pinHash":hash},{session});
    if(!order?.receipt) throw new OrderError("Delivery changed. Refresh.");
    const policy=await pilotPolicy();
    if(order.payment && data.collected!=="yes") throw new OrderError("Confirm collection of the displayed product and delivery amount.");
    if(order.payment?.method==="cod") await lockRider(user._id,session);
    changed = await db.orders.updateOne({...owned,"delivery.state":"picked up","delivery.pinHash":hash},
      {$set:{...(order.payment?{payment:{...order.payment,state:order.payment.method==="cod"?"collected" as const:order.payment.state,collectedAt:now,dueAt:settlementDeadline(now,policy.settlementDays),deliveryFeeCollected:order.receipt.fee,riderEarnings:order.receipt.payout}}:{}),"delivery.state":"delivered","delivery.deliveredAt":now,updatedAt:now},$unset:{"delivery.pinHash":"","delivery.attempts":"","delivery.pinIssuedAt":""}},{session});
    }));
  } else throw new OrderError("This delivery action is unavailable for your role.");
  if (!changed?.modifiedCount) throw new OrderError("Delivery changed or is unavailable. Refresh to see its current status.");
}
