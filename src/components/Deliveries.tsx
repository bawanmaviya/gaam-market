import { pilotPolicy } from "@/server/payments";
import { PaymentPanel } from "./PaymentPanel";
import type { WithId } from "mongodb";
import { ActionForm } from "./ActionForm";
import { database, type User } from "@/server/mongo";
import { showWindow } from "@/server/orders";
import { displayPrice } from "@/lib/product";

export function DeliveryButton({id,step,label,riderId}:{id:string;step:string;label:string;riderId?:string}) {
  return <ActionForm command="delivery" button={label}>
    {riderId && <input type="hidden" name="riderId" value={riderId}/>}
    <input type="hidden" name="id" value={id}/><input type="hidden" name="step" value={step}/>
  </ActionForm>;
}
export async function Deliveries({user}:{user:WithId<User>}) {
  if (user.status !== "approved" || (user.role !== "rider" && user.role !== "admin")) return null;
  const db = await database();
  const places = await db.locations.find({active:true}).sort({name:1}).toArray();
  const names = new Map(places.map(place=>[place._id.toString(),place.name]));
  const admin = user.role === "admin";
  const windows = await db.windows.find({end:{$gt:new Date()},...(admin?{}:{origin:user.deliveryOrigin??"",destination:user.location})}).toArray();
  const open = await db.orders.find({status:"confirmed",delivery:{$exists:false},"receipt.windowId":{$in:windows.map(w=>w._id)}}).sort({"receipt.start":1}).toArray();
  const riders = admin ? await db.users.find({role:"rider",status:"approved",deliveryOrigin:{$exists:true}},
    {projection:{name:1,location:1,deliveryOrigin:1}}).toArray() : [];
  const assigned = await db.orders.find({status:"confirmed",...(admin?{delivery:{$exists:true}}:{"delivery.riderId":user._id})},
    {projection:{"delivery.pinHash":0}}).sort({updatedAt:-1}).toArray();
  const policy=await pilotPolicy();
  const exposure=assigned.filter(o=>o.payment?.method==="cod" && o.payment.settlement!=="confirmed" && o.delivery?.state!=="returned").reduce((sum,o)=>sum+(o.receipt?.subtotal??0),0);
  return <>{!admin && <p>COD exposure including assigned orders: {displayPrice(exposure)}. Limit: {displayPrice(policy.codLimitPaise)}.</p>}{!admin && <ActionForm command="delivery" button="Save pickup location" className="panel">
    <input type="hidden" name="step" value="route"/>
    <label>Pickup location<select name="origin" defaultValue={user.deliveryOrigin??""} required>
      <option value="">Choose location</option>{places.filter(p=>p._id.toString()!==user.location).map(p=><option key={p._id.toString()} value={p._id.toString()}>{p.name}</option>)}
    </select></label><p>Deliver to {names.get(user.location)??"your home location"}.</p></ActionForm>}
    <h2>Available deliveries</h2>{!open.length && <p>No confirmed orders available on this route.</p>}
    {open.map(order=>{
      const receipt=order.receipt!, id=order._id.toString();
      const slot=windows.find(w=>w._id.equals(receipt.windowId))!;
      return <article key={id} className="panel"><h3>{receipt.shopName}</h3><p>{names.get(slot.origin)} → {names.get(slot.destination)}</p>
        <p>{showWindow(slot.start)} – {showWindow(slot.end)} IST · Rider payout {displayPrice(receipt.payout)}</p>
        {admin ? <ActionForm command="delivery" button="Assign rider"><input type="hidden" name="step" value="assign"/>
          <input type="hidden" name="id" value={id}/><label>Route rider<select name="riderId" required defaultValue="">
            <option value="">Choose rider</option>{riders.filter(r=>r.location===slot.destination && r.deliveryOrigin===slot.origin).map(r=><option key={r._id.toString()} value={r._id.toString()}>{r.name}</option>)}
          </select></label></ActionForm> : <DeliveryButton id={id} step="assign" label="Claim delivery"/>}
      </article>;
    })}
    <h2>Assigned deliveries</h2>{!assigned.length && <p>No assigned deliveries.</p>}
    {assigned.map(order=>{
      const id=order._id.toString(), delivery=order.delivery!, receipt=order.receipt!;
      return <article key={id} className="panel"><h3>{receipt.shopName}</h3><p>Order {id} · {delivery.state}</p>
        <PaymentPanel order={order} user={user}/><p>{showWindow(receipt.start)} – {showWindow(receipt.end)} IST</p>
        {delivery.state!=="delivered" && <p>Deliver to {receipt.address}</p>}
        {!admin && delivery.state==="assigned" && <><p>Wait for the shop to confirm handover.</p><DeliveryButton id={id} step="release" label="Release assignment"/></>}
        {!admin && delivery.state==="released by shop" && <DeliveryButton id={id} step="pickup" label="Confirm pickup"/>}
        {!admin && delivery.state==="picked up" && <ActionForm command="delivery" button="Confirm delivery"><input type="hidden" name="id" value={id}/>
          <label><input type="checkbox" name="collected" value="yes" required/>Collected {displayPrice((order.payment?.method==="cod"?receipt.subtotal:0)+receipt.fee)} from the customer</label><input type="hidden" name="step" value="deliver"/><label>Customer handover code<input name="pin" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6}/></label></ActionForm>}
      </article>;
    })}</>;
}
