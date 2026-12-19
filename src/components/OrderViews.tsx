import { PaymentPanel } from "./PaymentPanel";
import { DeliveryCode } from "./DeliveryCode";
import { DeliveryButton } from "./Deliveries";
import Link from "next/link";
import type { WithId } from "mongodb";
import { database, type User } from "@/server/mongo";
import { quote, showWindow } from "@/server/orders";
import { displayPrice } from "@/lib/product";
import { ActionForm } from "./ActionForm";

export function QuantityForm({shopId, productId, cartId, version, quantity}: {shopId:string; productId:string; cartId:string; version:number; quantity:number}) {
  return <ActionForm command="cart-quantity" button={quantity ? "Update cart" : "Add to cart"}>
    <input type="hidden" name="shopId" value={shopId}/><input type="hidden" name="productId" value={productId}/>
    <input type="hidden" name="cartId" value={cartId}/>
    <input type="hidden" name="version" value={version}/>
    <label>{quantity ? "Quantity (0 to remove)" : "Quantity"}<input type="number" name="quantity" min={quantity ? 0 : 1} max="99" required defaultValue={quantity || 1}/></label>
  </ActionForm>;
}

export async function Cart({user}:{user:WithId<User>}) {
  const db = await database();
  const cart = await db.orders.findOne({customerId:user._id,status:"cart"});
  if (!cart) return <p>Your cart is empty. <Link href="/shops">Browse shops</Link></p>;
  const shop = await db.users.findOne({_id:cart.shopId,role:"shop",status:"approved"});
  const q = await quote(cart);
  const slots = shop ? await db.windows.find({origin:shop.location,destination:user.location,cutoff:{$gt:new Date()},remaining:{$gt:0}}).sort({start:1}).toArray() : [];
  return <><h2>{shop?.details.shopName ?? "Shop unavailable"}</h2><Link href={"/shops/"+cart.shopId}>Continue shopping</Link>
    {q.items.map(i=><article key={i.id} className="panel"><h3>{i.name}</h3>
      <p>{displayPrice(i.pricePaise)} / {i.unit} · {i.available ? "Available" : "Unavailable"}</p>
      <QuantityForm shopId={cart.shopId.toString()} productId={i.id} cartId={cart._id.toString()} version={cart.version} quantity={i.quantity}/>
    </article>)}
    <h2>Checkout</h2><p>Products: {displayPrice(q.subtotal)}</p><p>Deliver to: {user.details.address}</p>
    {!q.items.every(i=>i.available) ? <p>Remove unavailable items to continue.</p> : !slots.length ?
      <p>No scheduled delivery with capacity is available for this route. Your cart is saved.</p> :
      slots.map(s=><ActionForm key={s._id.toString()} command="checkout" button="Place order request" className="panel">
        <input type="hidden" name="id" value={cart._id.toString()}/><input type="hidden" name="quote" value={q.signature}/>
        <input type="hidden" name="window" value={s._id.toString()}/>
        <p>{showWindow(s.start)} – {showWindow(s.end)} IST</p>
        <p>Delivery: {displayPrice(s.fee)} · Total: {displayPrice(q.subtotal+s.fee)}</p>
        <label>Product payment<select name="payment"><option value="cod">Cash on delivery</option><option value="shop">Pay shop directly</option></select></label><p>The shop will confirm availability. Direct shop payments require shop confirmation before assignment.</p>
      </ActionForm>)}</>;
}

export async function Orders({user}:{user:WithId<User>}) {
  const db = await database();
  const owner = user.role === "shop" ? {shopId:user._id} : {customerId:user._id};
  const orders = await db.orders.find({...owner,status:{$ne:"cart"}}).sort({updatedAt:-1}).toArray();
  const riders = user.role === "shop" ? await db.users.find({_id:{$in:orders.flatMap(o=>o.delivery?[o.delivery.riderId]:[])}},{projection:{name:1}}).toArray() : [];
  if (!orders.length) return <p>No order requests yet.</p>;
  return <div className="stack">{orders.map(o=>{
    const r=o.receipt;
    if (!r) return null;
    return <article key={o._id.toString()} className="panel"><h2>{r.shopName}</h2><p>Order {o._id.toString()} · {o.status}</p>
      <ul>{r.items.map((i,index)=><li key={index}>{i.quantity} × {i.name} ({i.unit}) · {displayPrice(i.quantity*i.pricePaise)}</li>)}</ul>
      <PaymentPanel order={o} user={user}/><p>Delivery: {displayPrice(r.fee)} · Total: {displayPrice(r.subtotal+r.fee)}</p>
      <p>{showWindow(r.start)} – {showWindow(r.end)} IST</p>
      {o.delivery && <p>Delivery: {o.delivery.state}</p>}
      {user.role==="customer" && o.delivery?.state==="picked up" && <DeliveryCode id={o._id.toString()}/>}
      {user.role==="shop" && user.status==="approved" && o.delivery?.state==="assigned" && <>
        <p>Assigned rider: {riders.find(r=>r._id.equals(o.delivery?.riderId))?.name}. Check the order reference before handing over the parcel.</p>
        <DeliveryButton id={o._id.toString()} step="handover" riderId={o.delivery.riderId.toString()} label="Confirm shop handover"/></>}
      {user.role==="shop" && user.status==="approved" && o.status==="requested" &&
        <ActionForm command="order-decision" button="Save decision"><input type="hidden" name="id" value={o._id.toString()}/>
          <label>Availability<select name="decision" defaultValue="" required><option value="" disabled>Choose a decision</option>
            <option value="confirmed">Confirm all items at the listed prices</option><option value="declined">Decline request</option></select></label>
        </ActionForm>}</article>;
  })}</div>;
}

export async function Windows() {
  const db=await database();
  const locations=await db.locations.find({active:true}).sort({name:1}).toArray();
  const names=new Map(locations.map(l=>[l._id.toString(),l.name]));
  const slots=await db.windows.find({end:{$gt:new Date()}}).sort({start:1}).toArray();
  return <><ActionForm command="create-window" button="Publish window" className="panel">
    {["origin","destination"].map(k=><label key={k}>{k==="origin"?"Shop location":"Customer location"}<select name={k} required defaultValue="">
      <option value="" disabled>Choose location</option>{locations.map(l=><option key={l._id.toString()} value={l._id.toString()}>{l.name}</option>)}</select></label>)}
    {["cutoff","start","end"].map(k=><label key={k}>{k==="cutoff"?"Order cutoff":k==="start"?"Delivery starts":"Delivery ends"} (IST)<input required type="datetime-local" name={k}/></label>)}
    <label>Order capacity<input required type="number" name="capacity" min="1" max="9999"/></label>
    <label>Customer delivery charge (₹)<input required type="number" name="fee" min="0" step=".01"/></label>
    <label>Rider payout (₹)<input required type="number" name="payout" min="0" step=".01"/></label>
  </ActionForm>{!slots.length && <p>No upcoming windows.</p>}{slots.map(s=><p className="panel" key={s._id.toString()}>
    {names.get(s.origin)} → {names.get(s.destination)} · {showWindow(s.start)} – {showWindow(s.end)} IST · {s.remaining}/{s.capacity} places remaining
  </p>)}</>;
}
