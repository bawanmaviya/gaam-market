import { ObjectId, type WithId, type ClientSession } from "mongodb";
import { z } from "zod";
import { database, type User } from "./mongo";
import { OrderError } from "./orders";

export type Payment = {
  method: "cod" | "shop";
  state: "unpaid" | "shop confirmed" | "collected";
  collectedAt?: Date;
  dueAt?: Date;
  deliveryFeeCollected?: number;
  riderEarnings?: number;
  settlement?: "reported" | "confirmed" | "disputed";
  settlementMethod?: "upi" | "cash";
  reference?: string;
};
export type MoneyEvent = {actor:ObjectId; at:Date; action:string; reason:string};
export async function pilotPolicy() {
  const db = await database();
  return await db.db.collection("settings").findOne({key:"pilot"}) ?? {codLimitPaise:200000,settlementDays:1};
}
export function settlementDeadline(now:Date,days:number) {
  const local = new Date(+now+19800000);
  local.setUTCHours(23,59,59,999);
  local.setUTCDate(local.getUTCDate()+days);
  return new Date(+local-19800000);
}
export async function lockRider(id:ObjectId, session:ClientSession) {
  const db=await database();
  await db.users.updateOne({_id:id},{$inc:{codRevision:1}},{session});
}
export async function assertExposure(id:ObjectId,amount:number,session:ClientSession) {
  const db=await database(), policy=await pilotPolicy();
  await lockRider(id,session);
  const orders=await db.orders.find({"delivery.riderId":id,"payment.method":"cod",
    "payment.settlement":{$ne:"confirmed"},"delivery.state":{$ne:"returned"}},{session}).toArray();
  const exposure=orders.reduce((total,order)=>total+(order.receipt?.subtotal??0),0);
  if(exposure+amount>policy.codLimitPaise) throw new OrderError("This assignment exceeds the rider’s outstanding COD limit.");
}
export async function moneyAction(user:WithId<User>,data:Record<string,string>) {
  const db=await database(), id=new ObjectId(z.string().regex(/^[a-f0-9]{24}$/).parse(data.id));
  const reason=z.string().trim().min(1).max(180).parse(data.reason??"");
  if(user.status!=="approved") throw new OrderError("Account approval required.");
  await db.client.withSession(session=>session.withTransaction(async()=>{
    const order=await db.orders.findOne({_id:id},{session});
    if(!order?.receipt) throw new OrderError("Order unavailable.");
    const seller=user.role==="shop" && order.shopId.equals(user._id);
    const rider=user.role==="rider" && order.delivery?.riderId.equals(user._id);
    const admin=user.role==="admin";
    const now=new Date();
    let payment:Payment|undefined=order.payment;
    let delivery=order.delivery;
    if(data.step==="choose" && user.role==="customer" && order.customerId.equals(user._id) && !payment && !delivery) {
      payment={method:z.enum(["cod","shop"]).parse(data.method),state:"unpaid"};
    } else if(data.step==="paid" && seller && payment?.method==="shop" && payment.state==="unpaid" && !delivery) {
      payment={...payment,state:"shop confirmed"};
    } else if(data.step==="report" && rider && payment?.state==="collected" && payment.settlement!=="confirmed") {
      payment={...payment,settlement:"reported",settlementMethod:z.enum(["upi","cash"]).parse(data.method),reference:reason};
    } else if((data.step==="confirm" || data.step==="dispute") && (seller||admin) && payment?.state==="collected" && payment.settlement!=="confirmed") {
      if(data.step==="dispute" && payment.settlement==="disputed") throw new OrderError("This settlement is already disputed.");
      if(!admin && payment.settlement!=="reported") throw new OrderError("Wait for the rider’s payment report.");
      payment={...payment,settlement:data.step==="confirm"?"confirmed":"disputed"};
      await lockRider(delivery!.riderId,session);
    } else if(data.step==="failed" && rider && delivery?.state==="picked up") {
      delivery={...delivery,state:"failed"};
      delete delivery.pinHash;
      delete delivery.pinIssuedAt;
    } else if(data.step==="returned" && seller && delivery?.state==="failed") {
      await lockRider(delivery.riderId,session);
      delivery={...delivery,state:"returned"};
    } else if(data.step==="retry" && user.role==="customer" && order.customerId.equals(user._id) && delivery?.state==="returned") {
      const windowId=new ObjectId(z.string().regex(/^[a-f0-9]{24}$/).parse(data.window));
      const old=await db.windows.findOne({_id:order.receipt.windowId},{session});
      const slot=await db.windows.findOneAndUpdate({_id:windowId,origin:old?.origin,destination:order.receipt.destination,
        fee:order.receipt.fee,payout:order.receipt.payout,cutoff:{$gt:now},remaining:{$gt:0}},
        {$inc:{remaining:-1}},{session});
      if(!slot)throw new OrderError("Choose an available window with the original delivery price.");
      await db.orders.updateOne({_id:id},{$set:{"receipt.windowId":slot._id,"receipt.start":slot.start,"receipt.end":slot.end,status:"requested"},
        $unset:{delivery:""},$push:{deliveryHistory:delivery,moneyEvents:{actor:user._id,at:now,action:"retry",reason}}},{session});
      return;
    } else throw new OrderError("This operation is unavailable in the current order state.");
    await db.orders.updateOne({_id:id},{$set:{...(payment?{payment}:{}),...(delivery?{delivery}:{}),updatedAt:now},
      $push:{moneyEvents:{actor:user._id,at:now,action:data.step,reason}}},{session});
  }));
}
